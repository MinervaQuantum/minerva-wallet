/**
 * Hash-ladder (MHL-1, algorithm 2) accounts in the mobile app.
 *
 * Signing, the journal rule and nonce pinning live in the wallet core
 * (wallet/packages/evm/src/hashLadder.ts). This module only wires the core to the encrypted
 * profile and adds the checks the app can make before anything is signed:
 *   - one hash-ladder operation at a time (withHashLadderLock),
 *   - the network must have the minervaHashLadder fork active,
 *   - the balance must cover the fee the core will set, because a signed transaction the node
 *     refuses stays in the journal and blocks that nonce until it can be broadcast,
 *   - a rotation's new seed is saved before the rotation is signed, and the new key replaces the
 *     old one only once the rotation is mined.
 * Rules: network/docs/architecture/hash-ladder-accounts.md, section 3.
 */
import type { Hex } from "@minerva/core";
import {
  HashLadderPendingError,
  MHL1_CAPACITY,
  isHashLadderActive,
  readHashLadderStatus,
  rotateHashLadderKey,
  sendHashLadderCall,
  waitHashLadderReceipt,
  type HashLadderRpcConfig,
  type HashLadderStatus,
} from "@minerva/evm";
import { mhl1AccountKey } from "@minervaquantum/pq-native-tx";
import {
  generateHashLadderSeed,
  getActiveWalletSlot,
  getUnlockedWalletProfileForSlot,
  hashLadderJournalForSlot,
  isHashLadderProfile,
  rememberPendingHashLadderRotation,
  rotateStoredHashLadderKey,
  withHashLadderLock,
  type MinervaDevPQWalletProfile,
} from "@/lib/pqDevWallet";

export { HashLadderPendingError, MHL1_CAPACITY, type HashLadderStatus };

/** Same text as the browser extension uses when a site asks a hash-based account to sign a message. */
export const HASH_LADDER_MESSAGE_SIGNING_REFUSAL =
  "This account uses a hash-based key, which signs transactions only. Use an ML-DSA-65 account to sign messages for this site.";

export const HASH_LADDER_NO_REPLACEMENT_TEXT =
  "A pending transaction from this account cannot be replaced or cancelled: wait for it to confirm.";

export const HASH_LADDER_NETWORK_REFUSAL = "This network does not accept hash-based accounts yet.";

export const HASH_LADDER_DEPLOY_REFUSAL =
  "A hash-based account deploys itself the first time its key is rotated; nothing to do now.";

export const HASH_LADDER_DEVICE_KEYS_REFUSAL =
  "Device keys are not available for a hash-based account. A hash-based key belongs to one device; use an ML-DSA-65 account for multi-device use.";

export const HASH_LADDER_REPLACEMENT_REFUSAL =
  "A hash-based account cannot speed up or cancel a transaction: a second signature at the same nonce would weaken its one-time key. Wait for it to confirm.";

export interface HashLadderAvailability {
  active: boolean;
  forkBlock?: bigint;
  /** True until the first answer arrives. */
  checking?: boolean;
}

/** The detail line of the "Hash-based (MHL-1)" option, worded as in the extension. */
export function hashLadderOptionDetail(availability: HashLadderAvailability): string {
  if (availability.checking) return "Checking whether this network accepts hash-based accounts…";
  if (availability.active) {
    return "Security rests on keccak256 alone. Signs transactions only, 65,536 per key, then you rotate. One device per key.";
  }
  if (availability.forkBlock !== undefined) {
    return `Available on this network from block ${availability.forkBlock.toLocaleString("en-US")}.`;
  }
  return "Not available on this network yet: it needs the hash-ladder network upgrade.";
}

export function formatSignaturesLeft(status: Pick<HashLadderStatus, "signaturesLeft"> | undefined): string {
  if (!status) return "—";
  return `${status.signaturesLeft.toLocaleString("en-US")} of ${MHL1_CAPACITY.toLocaleString("en-US")}`;
}

/** The wallet core's fee (one fee with headroom, no bump): gasFeeCap = 4 x max(gasPrice, 1 gwei). */
const CORE_DEFAULT_GAS = 400_000n;
const CORE_MIN_TIP = 1_000_000_000n;

async function rpc<T>(config: HashLadderRpcConfig, method: string, params: unknown[] = []): Promise<T> {
  const response = await fetch(config.rpcUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  const payload = (await response.json()) as { result?: T; error?: { message?: string } };
  if (payload.error) throw new Error(payload.error.message ?? `${method} failed`);
  return payload.result as T;
}

/**
 * The most a hash-ladder send can be charged in fees, matching the fee the core sets. Used by the
 * Send screen's Max and by the balance check before signing.
 */
export async function hashLadderMaxFeeWei(config: HashLadderRpcConfig, gas = CORE_DEFAULT_GAS): Promise<bigint> {
  const gasPrice = BigInt(await rpc<Hex>(config, "eth_gasPrice"));
  const tip = gasPrice > CORE_MIN_TIP ? gasPrice : CORE_MIN_TIP;
  return gas * tip * 4n;
}

async function assertNetworkAcceptsHashLadder(config: HashLadderRpcConfig) {
  const availability = await isHashLadderActive(config);
  if (!availability.active) {
    throw new Error(
      availability.forkBlock !== undefined
        ? `${HASH_LADDER_NETWORK_REFUSAL} Available from block ${availability.forkBlock.toLocaleString("en-US")}.`
        : HASH_LADDER_NETWORK_REFUSAL,
    );
  }
}

function unlockedHashLadderProfile(slot: string) {
  const profile = getUnlockedWalletProfileForSlot(slot);
  if (!isHashLadderProfile(profile)) throw new Error("Unlock the hash-based account before signing with it.");
  return profile;
}

/**
 * A rotation whose result was not saved (the app stopped after broadcasting, or the rotation was
 * still pending): when the account's control key is the key the pending seed builds for one of the
 * journal's nonces, that key is adopted. Returns true when the profile changed.
 */
async function adoptMinedRotation(slot: string, config: HashLadderRpcConfig, profile: MinervaDevPQWalletProfile): Promise<boolean> {
  if (!isHashLadderProfile(profile) || !profile.hashLadder.pendingRotationSeed) return false;
  const current = await readHashLadderStatus(config, profile.accountAddress, profile.hashLadder.accountKey);
  if (current.isControlKey) return false;
  const prefix = `${config.chainId}:`;
  const nonces = Object.keys(profile.hashLadder.journal)
    .filter((k) => k.startsWith(prefix))
    .map((k) => BigInt(k.slice(prefix.length)))
    .sort((a, b) => (a < b ? 1 : a > b ? -1 : 0))
    .slice(0, 4);
  for (const nonce of nonces) {
    const candidate = mhl1AccountKey(profile.hashLadder.pendingRotationSeed, nonce + 1n);
    const status = await readHashLadderStatus(config, profile.accountAddress, candidate);
    if (status.isControlKey) {
      await rotateStoredHashLadderKey(slot, { seed: profile.hashLadder.pendingRotationSeed, accountKey: candidate });
      return true;
    }
  }
  return false;
}

/** Runs the pending-rotation check for the unlocked active account. Safe to call on every refresh. */
export function resumeHashLadderRotation(config: HashLadderRpcConfig): Promise<boolean> {
  const slot = getActiveWalletSlot();
  return withHashLadderLock(async () => {
    const profile = getUnlockedWalletProfileForSlot(slot);
    if (!isHashLadderProfile(profile) || !profile.hashLadder.pendingRotationSeed) return false;
    return adoptMinedRotation(slot, config, profile);
  });
}

/**
 * Sends one call from the unlocked hash-ladder account through the wallet core. Never retried
 * with another fee and never replaced: on a pending nonce the core rebroadcasts the journaled
 * bytes and throws HashLadderPendingError, whose message is shown as is.
 */
export function sendFromHashLadderAccount(
  config: HashLadderRpcConfig,
  call: { to: Hex; valueWei: bigint; data?: Hex },
): Promise<{ transactionHash: Hex; nonce: bigint; leaf: bigint; accountAddress: Hex }> {
  const slot = getActiveWalletSlot();
  return withHashLadderLock(async () => {
    let profile = unlockedHashLadderProfile(slot);
    await assertNetworkAcceptsHashLadder(config);
    if (await adoptMinedRotation(slot, config, profile)) profile = unlockedHashLadderProfile(slot);
    const [balanceHex, maxFee] = await Promise.all([
      rpc<Hex>(config, "eth_getBalance", [profile.accountAddress, "latest"]),
      hashLadderMaxFeeWei(config),
    ]);
    const balance = BigInt(balanceHex);
    if (balance < call.valueWei + maxFee) {
      throw new Error(
        "Balance does not cover the amount plus the network fee a hash-based account sets up front. Nothing was signed.",
      );
    }
    const sent = await sendHashLadderCall(
      { key: profile.hashLadder, address: profile.accountAddress, to: call.to, valueWei: call.valueWei, data: call.data },
      config,
      hashLadderJournalForSlot(slot),
    );
    return { ...sent, accountAddress: profile.accountAddress };
  });
}

export type HashLadderRotationResult =
  | { state: "confirmed"; transactionHash: Hex; profile: MinervaDevPQWalletProfile }
  | { state: "pending"; transactionHash: Hex };

/**
 * Rotates the unlocked hash-ladder account to a fresh key. The core deploys the account first if
 * needed and pins the new key to the rotation nonce. The new seed is saved (encrypted) before the
 * rotation is signed; the new key replaces the old one once the rotation is mined. If it is still
 * pending after the wait, the old key stays in place and the next refresh adopts the new key.
 */
export function rotateHashLadderAccount(config: HashLadderRpcConfig): Promise<HashLadderRotationResult> {
  const slot = getActiveWalletSlot();
  return withHashLadderLock(async () => {
    let profile = unlockedHashLadderProfile(slot);
    await assertNetworkAcceptsHashLadder(config);
    if (await adoptMinedRotation(slot, config, profile)) profile = unlockedHashLadderProfile(slot);
    const newSeed = await generateHashLadderSeed();
    await rememberPendingHashLadderRotation(slot, newSeed);
    profile = unlockedHashLadderProfile(slot);
    const rotated = await rotateHashLadderKey(
      { key: profile.hashLadder, address: profile.accountAddress, newSeed },
      config,
      hashLadderJournalForSlot(slot),
    );
    const receipt = await waitHashLadderReceipt(config, rotated.transactionHash, 90_000);
    if (!receipt) return { state: "pending", transactionHash: rotated.transactionHash };
    if (receipt.status !== "0x1") {
      throw new Error("The rotation transaction reverted. The current hash-based key stays in control.");
    }
    const next = await rotateStoredHashLadderKey(slot, { ...rotated });
    return { state: "confirmed", transactionHash: rotated.transactionHash, profile: next };
  });
}
