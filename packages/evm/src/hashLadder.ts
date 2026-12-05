// Hash-ladder accounts (algorithm 2, MHL-1) for the wallet apps.
//
// Spec: network/docs/architecture/hash-ladder-accounts.md. The node binds every
// one-time leaf to the account nonce (leaf = nonce - startNonce), so a leaf can never
// be used twice on chain. One risk remains that only the wallet can prevent: signing a
// second, different transaction at a nonce that is still pending (a fee bump, a
// "cancel", a second device). Both signatures would be public, and two signatures on one
// leaf let an attacker grind a forged third and front-run it. This module therefore never
// re-signs a nonce it has already signed: it keeps every signed raw transaction in a
// journal the app persists, and rebroadcasts those exact bytes instead.
import { encodeFunctionData, getAddress, keccak256, parseAbi, type Hex } from "viem";
import {
  MHL1_CAPACITY,
  MINERVA_HASH_LADDER_ACCOUNT_FACTORY,
  MINERVA_PQ_ALGORITHM_HASH_LADDER_1,
  MINERVA_ZERO_HASH,
  deriveMinervaHashLadderAccountAddress,
  mhl1AccountKey,
  mhl1KeyStartNonce,
  signMinervaPQTxV1,
} from "@minervaquantum/pq-native-tx";

export { MHL1_CAPACITY, MINERVA_PQ_ALGORITHM_HASH_LADDER_1 };

export interface HashLadderRpcConfig {
  chainId: number;
  rpcUrl: string;
}

/** What a wallet stores for a hash-ladder account. The seed is the only secret. */
export interface HashLadderKeyMaterial {
  /** 32-byte MHL-1 master seed of the current key. */
  seed: Hex;
  /** 72-byte account key: MHL-1 public key || startNonce. */
  accountKey: Hex;
}

/**
 * Signed raw transactions per (chain, account, nonce). The app persists it (encrypted with
 * the rest of the vault). A record is kept until the nonce is mined; keeping it longer is
 * harmless.
 */
export interface HashLadderJournal {
  get(chainId: number, account: Hex, nonce: bigint): Promise<Hex | undefined> | Hex | undefined;
  put(chainId: number, account: Hex, nonce: bigint, rawTransaction: Hex): Promise<void> | void;
}

/** An in-memory journal, for tests and scripts. Apps must persist theirs. */
export function memoryHashLadderJournal(): HashLadderJournal {
  const map = new Map<string, Hex>();
  const key = (c: number, a: Hex, n: bigint) => `${c}:${a.toLowerCase()}:${n}`;
  return {
    get: (c, a, n) => map.get(key(c, a, n)),
    put: (c, a, n, raw) => void map.set(key(c, a, n), raw),
  };
}

export class HashLadderPendingError extends Error {
  constructor(readonly nonce: bigint, readonly transactionHash: Hex | undefined) {
    super(
      `A transaction at nonce ${nonce} is still pending. A hash-based account cannot replace or cancel it, ` +
        "because a second signature on the same one-time key would weaken it. It has been rebroadcast; wait for it to confirm.",
    );
  }
}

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

/** A fresh random MHL-1 seed. */
export function randomHashLadderSeed(): Hex {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(32));
  return `0x${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}` as Hex;
}

/** Key material and counterfactual address of a new hash-ladder account. */
export function createHashLadderAccount(seed: Hex = randomHashLadderSeed(), salt: Hex = MINERVA_ZERO_HASH) {
  const accountKey = mhl1AccountKey(seed, 0);
  return { seed, accountKey, address: deriveMinervaHashLadderAccountAddress(accountKey, salt), salt };
}

/** Whether the network admits algorithm 2 at its next block (the minervaHashLadder fork). */
export async function isHashLadderActive(config: HashLadderRpcConfig): Promise<{ active: boolean; forkBlock?: bigint }> {
  try {
    const info = await rpc<{ forks?: Record<string, Hex | null>; activeAtNext?: Record<string, boolean> }>(config, "minerva_networkInfo");
    const at = info.forks?.minervaHashLadder;
    return { active: Boolean(info.activeAtNext?.minervaHashLadder), forkBlock: at ? BigInt(at) : undefined };
  } catch {
    return { active: false };
  }
}

export interface HashLadderStatus {
  address: Hex;
  deployed: boolean;
  /** Next account nonce (pending). */
  nonce: bigint;
  startNonce: bigint;
  /** Signatures this key can still make: 65,536 minus the leaves already consumed. */
  signaturesLeft: number;
  policyVersion: number;
  /** True when the key is the account's current control key (always true before deployment). */
  isControlKey: boolean;
}

interface AccountControl {
  deployed?: boolean;
  exists?: boolean;
  commitment?: Hex;
  policyVersion?: Hex | number;
}

export async function readHashLadderStatus(
  config: HashLadderRpcConfig,
  address: Hex,
  accountKey: Hex,
): Promise<HashLadderStatus> {
  const account = getAddress(address) as Hex;
  const [nonceHex, code, control] = await Promise.all([
    rpc<Hex>(config, "eth_getTransactionCount", [account, "pending"]),
    rpc<Hex>(config, "eth_getCode", [account, "latest"]),
    rpc<AccountControl>(config, "minerva_getAccountControl", [account]).catch(() => ({}) as AccountControl),
  ]);
  const nonce = BigInt(nonceHex);
  const startNonce = mhl1KeyStartNonce(accountKey);
  const deployed = code !== "0x" && code.length > 2;
  const policyVersion = control.policyVersion === undefined ? 0 : Number(control.policyVersion);
  const isControlKey = !deployed || (control.commitment ?? "").toLowerCase() === keccak256(accountKey).toLowerCase();
  const used = nonce > startNonce ? nonce - startNonce : 0n;
  return {
    address: account,
    deployed,
    nonce,
    startNonce,
    signaturesLeft: Math.max(0, MHL1_CAPACITY - Number(used)),
    policyVersion: deployed ? policyVersion : 0,
    isControlKey,
  };
}

async function receiptOf(config: HashLadderRpcConfig, hash: Hex) {
  return rpc<{ status: Hex; blockNumber: Hex } | null>(config, "eth_getTransactionReceipt", [hash]);
}

export interface HashLadderCall {
  key: HashLadderKeyMaterial;
  address: Hex;
  to: Hex;
  valueWei?: bigint;
  data?: Hex;
  gas?: bigint;
  salt?: Hex;
  /** Refuse to sign unless the account's next nonce is exactly this one. */
  expectedNonce?: bigint;
}

/**
 * Signs and submits one call from a hash-ladder account at its next nonce. Never re-signs a
 * nonce: if the journal already holds a transaction for it, those bytes are rebroadcast and
 * HashLadderPendingError is thrown.
 */
export async function sendHashLadderCall(
  call: HashLadderCall,
  config: HashLadderRpcConfig,
  journal: HashLadderJournal,
): Promise<{ transactionHash: Hex; nonce: bigint; leaf: bigint }> {
  const status = await readHashLadderStatus(config, call.address, call.key.accountKey);
  if (!status.isControlKey) throw new Error("This key is no longer the account's control key.");
  if (status.nonce < status.startNonce) throw new Error("This key is not usable yet: its startNonce is above the account nonce.");
  if (call.expectedNonce !== undefined && status.nonce !== call.expectedNonce) {
    throw new Error(`The account nonce moved from ${call.expectedNonce} to ${status.nonce}; nothing was signed. Try again.`);
  }
  const leaf = status.nonce - status.startNonce;
  if (leaf >= BigInt(MHL1_CAPACITY)) throw new Error("This key has used all 65,536 signatures. Rotate to a new key.");

  const existing = await journal.get(config.chainId, status.address, status.nonce);
  if (existing) {
    let hash: Hex | undefined;
    try {
      hash = await rpc<Hex>(config, "minerva_sendRawPQTransaction", [existing]);
    } catch {
      // Already known to the node, or mined in the meantime: nothing to resend.
    }
    throw new HashLadderPendingError(status.nonce, hash);
  }

  // One fee, set once with headroom: there is no fee bump for a hash-based account.
  const gasPrice = BigInt(await rpc<Hex>(config, "eth_gasPrice"));
  const tip = gasPrice > 1_000_000_000n ? gasPrice : 1_000_000_000n;
  const gas = call.gas ?? 400_000n;
  const signed = signMinervaPQTxV1({
    chainId: config.chainId,
    nonce: status.nonce,
    gasTipCap: tip,
    gasFeeCap: tip * 4n,
    gas,
    account: status.address,
    factorySalt: call.salt ?? MINERVA_ZERO_HASH,
    to: getAddress(call.to) as Hex,
    value: call.valueWei ?? 0n,
    data: call.data ?? "0x",
    pqAlgorithm: MINERVA_PQ_ALGORITHM_HASH_LADDER_1,
    pqPublicKey: call.key.accountKey,
    mhl1Seed: call.key.seed,
    policyVersion: status.policyVersion,
  });
  // Journal first: if the app dies after broadcasting, the next attempt rebroadcasts these
  // bytes instead of signing the same leaf again.
  await journal.put(config.chainId, status.address, status.nonce, signed.rawTransaction);
  const transactionHash = await rpc<Hex>(config, "minerva_sendRawPQTransaction", [signed.rawTransaction]);
  return { transactionHash, nonce: status.nonce, leaf };
}

/** Waits for a receipt; returns undefined on timeout. */
export async function waitHashLadderReceipt(config: HashLadderRpcConfig, hash: Hex, timeoutMs = 120_000) {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    const r = await receiptOf(config, hash);
    if (r) return r;
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  return undefined;
}

const factoryAbi = parseAbi(["function createAccount(bytes32 salt, bytes publicKey) returns (address)"]);
const accountAbi = parseAbi(["function rotateNative(bytes newPublicKey)"]);

/**
 * Rotates a hash-ladder account to a new key: deploys the account first if it is still
 * counterfactual (paid by the account), then calls rotateNative with a key whose startNonce
 * is the rotation transaction's nonce plus one. Returns the new key material; the app must
 * store it before discarding the old seed.
 */
export async function rotateHashLadderKey(
  args: { key: HashLadderKeyMaterial; address: Hex; newSeed?: Hex; salt?: Hex },
  config: HashLadderRpcConfig,
  journal: HashLadderJournal,
): Promise<HashLadderKeyMaterial & { transactionHash: Hex }> {
  let status = await readHashLadderStatus(config, args.address, args.key.accountKey);
  if (!status.deployed) {
    const deploy = await sendHashLadderCall(
      {
        key: args.key,
        address: args.address,
        to: MINERVA_HASH_LADDER_ACCOUNT_FACTORY,
        data: encodeFunctionData({ abi: factoryAbi, functionName: "createAccount", args: [args.salt ?? MINERVA_ZERO_HASH, args.key.accountKey] }),
        gas: 3_000_000n,
        salt: args.salt,
      },
      config,
      journal,
    );
    const r = await waitHashLadderReceipt(config, deploy.transactionHash);
    if (!r || r.status !== "0x1") throw new Error("The account could not be deployed; try the rotation again once it confirms.");
    status = await readHashLadderStatus(config, args.address, args.key.accountKey);
  }
  // The new key's startNonce must be exactly the rotation nonce plus one: higher would make
  // it unusable after the old key is retired. expectedNonce makes the send refuse if the
  // nonce moved (for example a pending transaction dropped from the mempool).
  const newSeed = args.newSeed ?? randomHashLadderSeed();
  const newKey = mhl1AccountKey(newSeed, status.nonce + 1n);
  const sent = await sendHashLadderCall(
    {
      expectedNonce: status.nonce,
      key: args.key,
      address: args.address,
      to: args.address,
      data: encodeFunctionData({ abi: accountAbi, functionName: "rotateNative", args: [newKey] }),
      gas: 400_000n,
      salt: args.salt,
    },
    config,
    journal,
  );
  return { seed: newSeed, accountKey: newKey, transactionHash: sent.transactionHash };
}

/**
 * Finds the key a rotation installed when the wallet saved the rotation's seed but not the
 * resulting key (it stopped after broadcasting, or the rotation was still pending). The
 * rotation's nonce is in the journal, because sendHashLadderCall journals before it
 * broadcasts, so the new key is mhl1AccountKey(pendingSeed, journaledNonce + 1) for one of the
 * latest journaled nonces. Returns that key when it is the account's control key on chain.
 */
export async function findRotatedHashLadderKey(
  config: HashLadderRpcConfig,
  address: Hex,
  pendingSeed: Hex,
  journaledNonces: readonly bigint[],
): Promise<HashLadderKeyMaterial | undefined> {
  const latest = [...journaledNonces].sort((a, b) => (a < b ? 1 : a > b ? -1 : 0)).slice(0, 4);
  for (const nonce of latest) {
    const accountKey = mhl1AccountKey(pendingSeed, nonce + 1n);
    if ((await readHashLadderStatus(config, address, accountKey)).isControlKey) return { seed: pendingSeed, accountKey };
  }
  return undefined;
}

/** The most a hash-ladder send can cost in fees: the core's one fee cap times the gas limit. */
export async function hashLadderMaxFeeWei(config: HashLadderRpcConfig, gas = 400_000n): Promise<bigint> {
  const gasPrice = BigInt(await rpc<Hex>(config, "eth_gasPrice"));
  const tip = gasPrice > 1_000_000_000n ? gasPrice : 1_000_000_000n;
  return tip * 4n * gas;
}
