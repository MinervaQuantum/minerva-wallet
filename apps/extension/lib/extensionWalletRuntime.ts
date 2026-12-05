import { getAddress, keccak256, type Hex } from "viem";
import { getChainDefinition, sendMinervaNativeCall } from "@minerva/evm";
import {
  deployMinervaDevPQAccount,
  deployMinervaPQAccountFromAccount,
  encodeErc20Transfer,
  formatBalanceWei,
  formatTokenUnits,
  generateMLDSA65KeyPair,
  parseNativeAmountToWei,
  parseTokenAmount,
  readAccountSnapshot,
  readMinervaDevPQRotateAuthorization,
  readMinervaDevPQTransferAuthorization,
  requestMinervaDevnetFaucet,
  sendMinervaDevPQKeyRotation,
  sendMinervaDevPQTransfer,
  sendMinervaPQDirectCall,
  signMinervaPQAccountAuthorization,
} from "@minerva/evm";
import {
  HashLadderPendingError,
  MHL1_CAPACITY,
  defaultMinervaRpcUrl,
  findRotatedHashLadderKey,
  hashLadderMaxFeeWei,
  isHashLadderActive,
  randomHashLadderSeed,
  readHashLadderStatus,
  rotateHashLadderKey,
  sendHashLadderCall,
  waitHashLadderReceipt,
  type HashLadderJournal,
} from "@minerva/evm";
import {
  reloadExtensionWalletProfile,
  rememberExtensionAccount,
  readExtensionPQAccount,
  recordExtensionActivity,
  saveExtensionWalletProfile,
  type ExtensionPQWalletProfile,
} from "./extensionWalletVault";

/** Maps a shared-package receipt status to an activity badge. RPC submissions return "pending"
 *  until the receipt is read; the vault resolves those on the next activity read. */
function activityStatus(status: string | undefined): "pending" | "success" | "failed" {
  if (status === "success" || status === "0x1") return "success";
  if (status === "pending" || status === undefined) return "pending";
  return "failed";
}

export interface ExtensionWalletSnapshot {
  address: Hex;
  keyType: "mldsa65" | "hash-ladder";
  /** Hash-ladder accounts: signatures the current key can still make (of 65,536). */
  signaturesLeft?: number;
  chainId: number;
  chainName: string;
  balanceWei: bigint;
  balanceLabel: string;
  deployed: boolean;
  deploymentLabel: "Undeployed" | "Deployed";
  readinessLabel: string;
  latestBlock: string;
  publicKeyCommitment?: Hex;
}

export async function readExtensionWalletSnapshot(
  profile: ExtensionPQWalletProfile,
  passcode: string,
): Promise<{ profile: ExtensionPQWalletProfile; snapshot: ExtensionWalletSnapshot }> {
  if (isHashLadder(profile) && profile.hashLadder.pendingRotationSeed) {
    const current = profile;
    profile = await withHashLadderLock(() => freshHashLadderProfile(current, passcode));
  }
  const pqAccount = await readExtensionPQAccount(profile);
  const savedProfile = await rememberExtensionAccount(profile, pqAccount, passcode);
  const accountSnapshot = await readAccountSnapshot(pqAccount.accountAddress, { chainId: pqAccount.chainId });
  let signaturesLeft: number | undefined;
  if (savedProfile.keyType === "hash-ladder" && savedProfile.hashLadder) {
    signaturesLeft = (await readHashLadderStatus(hashLadderRpc(savedProfile), pqAccount.accountAddress, savedProfile.hashLadder.accountKey)).signaturesLeft;
  }
  return {
    profile: savedProfile,
    snapshot: {
      address: pqAccount.accountAddress,
      keyType: savedProfile.keyType ?? "mldsa65",
      signaturesLeft,
      chainId: pqAccount.chainId,
      chainName: accountSnapshot.chainName,
      balanceWei: accountSnapshot.balanceWei,
      balanceLabel: `${formatBalanceWei(accountSnapshot.balanceWei)} ${accountSnapshot.nativeCurrencySymbol}`,
      deployed: accountSnapshot.deployed,
      deploymentLabel: accountSnapshot.deployed ? "Deployed" : "Undeployed",
      readinessLabel: accountSnapshot.mrv?.readiness?.securityMode ?? (accountSnapshot.deployed ? "PQ Native" : "PQ Native Pending Deployment"),
      latestBlock: accountSnapshot.latestBlock.toString(),
      publicKeyCommitment: savedProfile.currentPublicKeyCommitment ?? pqAccount.publicKeyCommitment,
    },
  };
}

function hashLadderRpc(profile: ExtensionPQWalletProfile) {
  return { chainId: profile.chainId, rpcUrl: defaultMinervaRpcUrl(profile.chainId) };
}

/**
 * The journal of signed raw transactions lives in the encrypted profile. put() saves the
 * profile before the transaction is broadcast, so a crash cannot lead to signing the same
 * one-time leaf twice.
 */
function profileJournal(profile: ExtensionPQWalletProfile, passcode: string): HashLadderJournal {
  const material = profile.hashLadder!;
  const key = (chainId: number, nonce: bigint) => `${chainId}:${nonce}`;
  return {
    get: (chainId, _account, nonce) => material.journal[key(chainId, nonce)],
    put: async (chainId, _account, nonce, raw) => {
      material.journal[key(chainId, nonce)] = raw;
      // Keep the journal short: entries far below the current nonce are mined.
      const keys = Object.keys(material.journal).filter((k) => k.startsWith(`${chainId}:`));
      for (const k of keys) if (BigInt(k.split(":")[1]) + 64n < nonce) delete material.journal[k];
      await saveExtensionWalletProfile(profile, passcode);
    },
  };
}

type HashLadderProfile = ExtensionPQWalletProfile & {
  hashLadder: NonNullable<ExtensionPQWalletProfile["hashLadder"]>;
  accountAddress: Hex;
};

let localHashLadderQueue: Promise<unknown> = Promise.resolve();

/**
 * Runs a hash-ladder signing operation alone. The popup and the background worker both sign;
 * without one lock across them, a transfer and a dapp request could read the same nonce and
 * sign two different transactions on one one-time leaf. Web Locks are shared by every context
 * of the extension's origin; the promise chain is a fallback for contexts without them.
 */
function withHashLadderLock<T>(fn: () => Promise<T>): Promise<T> {
  const locks = (globalThis.navigator as Navigator | undefined)?.locks;
  if (locks?.request) return locks.request("minerva-hash-ladder-signing", { mode: "exclusive" }, fn) as Promise<T>;
  const run = localHashLadderQueue.then(fn, fn);
  localHashLadderQueue = run.catch(() => undefined);
  return run;
}

/**
 * Inside the lock: the latest stored profile (another context may have signed since this copy
 * was unlocked), with a rotation whose new key was not installed yet adopted from the chain.
 */
async function freshHashLadderProfile(profile: HashLadderProfile, passcode: string): Promise<HashLadderProfile> {
  const stored = await reloadExtensionWalletProfile(profile, passcode);
  if (!isHashLadder(stored)) throw new Error("This account is no longer a hash-based account in the wallet.");
  const pendingSeed = stored.hashLadder.pendingRotationSeed;
  if (!pendingSeed) return stored;
  const config = hashLadderRpc(stored);
  if ((await readHashLadderStatus(config, stored.accountAddress, stored.hashLadder.accountKey)).isControlKey) return stored;
  const prefix = `${stored.chainId}:`;
  const nonces = Object.keys(stored.hashLadder.journal)
    .filter((k) => k.startsWith(prefix))
    .map((k) => BigInt(k.slice(prefix.length)));
  const adopted = await findRotatedHashLadderKey(config, stored.accountAddress, pendingSeed, nonces);
  if (!adopted) return stored;
  const next: HashLadderProfile = {
    ...stored,
    hashLadder: { seed: adopted.seed, accountKey: adopted.accountKey, journal: stored.hashLadder.journal },
    currentPublicKeyCommitment: keccak256(adopted.accountKey),
    keyVersion: stored.keyVersion + 1,
    lastRotationAt: new Date().toISOString(),
  };
  await saveExtensionWalletProfile(next, passcode);
  return next;
}

/** Signing checks that keep a refused transaction from sitting in the journal and blocking its nonce. */
async function assertHashLadderCanSign(profile: HashLadderProfile, valueWei: bigint) {
  const config = hashLadderRpc(profile);
  const { active } = await isHashLadderActive(config);
  if (!active) throw new Error("This network does not accept hash-based accounts yet. Nothing was signed.");
  const [balanceHex, maxFee] = await Promise.all([
    fetch(config.rpcUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getBalance", params: [profile.accountAddress, "latest"] }),
    })
      .then((r) => r.json() as Promise<{ result?: Hex }>)
      .then((r) => BigInt(r.result ?? "0x0")),
    hashLadderMaxFeeWei(config),
  ]);
  if (balanceHex < valueWei + maxFee) {
    throw new Error("Balance does not cover the amount plus the network fee a hash-based account sets up front. Nothing was signed.");
  }
}

function isHashLadder(profile: ExtensionPQWalletProfile): profile is ExtensionPQWalletProfile & { hashLadder: NonNullable<ExtensionPQWalletProfile["hashLadder"]>; accountAddress: Hex } {
  return profile.keyType === "hash-ladder" && Boolean(profile.hashLadder) && Boolean(profile.accountAddress);
}

export async function requestExtensionFaucet(profile: ExtensionPQWalletProfile, passcode: string) {
  const pqAccount = await readExtensionPQAccount(profile);
  // A hash-ladder account is only funded: the faucet deploys ML-DSA accounts, and this one
  // deploys itself at its first key rotation.
  const receipt = await requestMinervaDevnetFaucet(
    pqAccount.accountAddress,
    { chainId: pqAccount.chainId },
    isHashLadder(profile) ? undefined : { publicKey: profile.deploymentPublicKey, salt: pqAccount.salt, deployAccount: true },
  );
  await rememberExtensionAccount(profile, pqAccount, passcode);
  await recordExtensionActivity({
    type: "receive",
    title: "Faucet funded account",
    detail: `${formatBalanceWei(BigInt(receipt.amountWei))} MRV`,
    hash: receipt.hash,
    status: "success",
    account: pqAccount.accountAddress,
  });
  return receipt;
}

export async function deployExtensionAccount(profile: ExtensionPQWalletProfile, passcode: string) {
  if (isHashLadder(profile)) {
    throw new Error("A hash-based account deploys itself the first time its key is rotated; nothing to do now.");
  }
  // Networks with a faucet deploy through it (devnet, testnet); elsewhere the account pays for
  // its own deployment with a direct call to the factory.
  const hasFaucet = Boolean(getChainDefinition(profile.chainId)?.faucetUrl);
  const receipt = hasFaucet
    ? await deployMinervaDevPQAccount(
        { publicKey: profile.deploymentPublicKey, salt: profile.deploymentSalt },
        { chainId: profile.chainId },
      )
    : await deployMinervaPQAccountFromAccount(
        { publicKey: profile.currentKey.publicKey, privateKey: profile.currentKey.privateKey, salt: profile.deploymentSalt },
        { chainId: profile.chainId },
      );
  const pqAccount = await readExtensionPQAccount(profile);
  await rememberExtensionAccount(profile, pqAccount, passcode);
  if (receipt.transactionHash) {
    await recordExtensionActivity({
      type: "security",
      title: "Minerva Account deployed",
      detail: "Smart account is active onchain",
      hash: receipt.transactionHash,
      status: "success",
      account: pqAccount.accountAddress,
    });
  }
  return receipt;
}

export async function sendExtensionMrv(
  profile: ExtensionPQWalletProfile,
  passcode: string,
  args: { recipient: string; amount: string },
) {
  const target = getAddress(args.recipient) as Hex;
  const valueWei = parseNativeAmountToWei(args.amount);
  return sendExtensionDappTransaction(profile, passcode, { target, valueWei });
}

/** Sends an ERC-20 `transfer` from the Minerva Account as a PQ smart-account execution. */
export async function sendExtensionToken(
  profile: ExtensionPQWalletProfile,
  passcode: string,
  args: { token: { address: Hex; symbol: string; decimals: number }; recipient: string; amount: string },
) {
  const to = getAddress(args.recipient) as Hex;
  const amount = parseTokenAmount(args.amount, args.token.decimals);
  if (amount <= 0n) throw new Error("Amount must be greater than zero.");
  return sendExtensionDappTransaction(profile, passcode, {
    target: args.token.address,
    valueWei: 0n,
    data: encodeErc20Transfer(to, amount),
    activity: {
      title: `Sent ${formatTokenUnits(amount, args.token.decimals)} ${args.token.symbol}`,
      detail: `To ${to.slice(0, 6)}...${to.slice(-4)}`,
    },
  });
}

export async function sendExtensionDappTransaction(
  profile: ExtensionPQWalletProfile,
  passcode: string,
  args: { target: Hex; valueWei: string | bigint; data?: Hex; activity?: { title: string; detail?: string } },
) {
  const target = getAddress(args.target) as Hex;
  const valueWei = BigInt(args.valueWei);
  if (isHashLadder(profile)) {
    const config = hashLadderRpc(profile);
    let sent;
    try {
      sent = await withHashLadderLock(async () => {
        const fresh = await freshHashLadderProfile(profile, passcode);
        await assertHashLadderCanSign(fresh, valueWei);
        return sendHashLadderCall(
          { key: fresh.hashLadder, address: fresh.accountAddress, to: target, valueWei, data: args.data },
          config,
          profileJournal(fresh, passcode),
        );
      });
    } catch (error) {
      if (error instanceof HashLadderPendingError) throw new Error(error.message);
      throw error;
    }
    await recordExtensionActivity({
      type: "send",
      title: args.activity?.title ?? (valueWei > 0n ? `Sent ${formatBalanceWei(valueWei)} MRV` : "Submitted dapp transaction"),
      detail: args.activity?.detail ?? `To ${target.slice(0, 6)}...${target.slice(-4)}`,
      hash: sent.transactionHash,
      status: "pending",
      account: profile.accountAddress,
    });
    return { transactionHash: sent.transactionHash, status: "pending" as const, accountAddress: profile.accountAddress, target, valueWei: valueWei.toString() };
  }
  const pqAccount = await readExtensionPQAccount(profile);
  let receipt;
  if (!pqAccount.deployed) {
    // A counterfactual account spends directly: the PQ envelope is the call. No deployment,
    // no faucet (the mainnet has none), no contract nonce.
    receipt = await sendMinervaPQDirectCall(
      {
        accountAddress: pqAccount.accountAddress,
        target,
        valueWei,
        data: args.data,
        publicKey: profile.currentKey.publicKey,
        privateKey: profile.currentKey.privateKey,
        salt: pqAccount.salt,
      },
      { chainId: pqAccount.chainId },
    );
  } else {
    const authorization = await readMinervaDevPQTransferAuthorization(
      {
        accountAddress: pqAccount.accountAddress,
        target,
        valueWei,
        data: args.data,
      },
      { chainId: pqAccount.chainId },
    );
    const signature = signMinervaPQAccountAuthorization(authorization.message, profile.currentKey.privateKey);
    receipt = await sendMinervaDevPQTransfer(
      {
        accountAddress: pqAccount.accountAddress,
        target,
        valueWei,
        data: args.data,
        nonce: authorization.nonce,
        signature,
        publicKey: profile.currentKey.publicKey,
        privateKey: profile.currentKey.privateKey,
        salt: pqAccount.salt,
      },
      { chainId: pqAccount.chainId },
    );
  }
  await rememberExtensionAccount(profile, pqAccount, passcode);
  await recordExtensionActivity({
    type: "send",
    title: args.activity?.title ?? (valueWei > 0n ? `Sent ${formatBalanceWei(valueWei)} MRV` : "Submitted dapp transaction"),
    detail: args.activity?.detail ?? `To ${target.slice(0, 6)}...${target.slice(-4)}`,
    hash: receipt.transactionHash,
    status: activityStatus(receipt.status),
    account: pqAccount.accountAddress,
  });
  return receipt;
}

export async function rotateExtensionPQKey(profile: ExtensionPQWalletProfile, passcode: string) {
  if (isHashLadder(profile)) return rotateExtensionHashLadderKey(profile, passcode);
  let pqAccount = await readExtensionPQAccount(profile);
  if (!pqAccount.deployed) {
    // Rotation lives in the account contract, so a counterfactual account is deployed first.
    await deployExtensionAccount(profile, passcode);
    pqAccount = await readExtensionPQAccount(profile);
    if (!pqAccount.deployed) throw new Error("The Minerva Account could not be deployed; try again once the deployment transaction is mined.");
  }
  const nextKey = generateMLDSA65KeyPair(globalThis.crypto.getRandomValues(new Uint8Array(32)));
  const authorization = await readMinervaDevPQRotateAuthorization(
    { accountAddress: pqAccount.accountAddress, newPublicKey: nextKey.publicKey },
    { chainId: pqAccount.chainId },
  );
  const signature = signMinervaPQAccountAuthorization(authorization.message, profile.currentKey.privateKey);
  const receipt = await sendMinervaDevPQKeyRotation(
    {
      accountAddress: pqAccount.accountAddress,
      newPublicKey: nextKey.publicKey,
      nonce: authorization.nonce,
      signature,
      publicKey: profile.currentKey.publicKey,
      privateKey: profile.currentKey.privateKey,
      salt: pqAccount.salt,
    },
    { chainId: pqAccount.chainId },
  );
  const nextProfile: ExtensionPQWalletProfile = {
    ...profile,
    currentKey: nextKey,
    currentPublicKeyCommitment: receipt.newPublicKeyCommitment ?? keccak256(nextKey.publicKey),
    keyVersion: profile.keyVersion + 1,
    lastRotationAt: new Date().toISOString(),
    lastRotationTransactionHash: receipt.transactionHash,
  };
  await saveExtensionWalletProfile(nextProfile, passcode);
  await recordExtensionActivity({
    type: "security",
    title: "PQ key rotated",
    detail: `ML-DSA key v${nextProfile.keyVersion} is active`,
    hash: receipt.transactionHash,
    status: activityStatus(receipt.status),
    account: pqAccount.accountAddress,
  });
  return { receipt, profile: nextProfile };
}

/**
 * Spend from another Minerva Account that enrolled this extension's key as a device key
 * (Minerva device keys). The extension signs only the native envelope with its own key; the
 * node admits it for a zero-value self-call and the account applies the scope the phone set.
 */
export async function sendExtensionDeviceCall(
  profile: ExtensionPQWalletProfile,
  args: { accountAddress: Hex; recipient: string; amount: string },
) {
  const accountAddress = getAddress(args.accountAddress) as Hex;
  const target = getAddress(args.recipient) as Hex;
  const valueWei = parseNativeAmountToWei(args.amount);
  const receipt = await sendMinervaNativeCall(
    {
      accountAddress,
      target,
      valueWei,
      publicKey: profile.currentKey.publicKey,
      privateKey: profile.currentKey.privateKey,
      salt: profile.deploymentSalt,
    },
    { chainId: profile.chainId },
  );
  await recordExtensionActivity({
    type: "send",
    title: `Device-key spend of ${formatBalanceWei(valueWei)} MRV`,
    detail: `From ${accountAddress.slice(0, 6)}...${accountAddress.slice(-4)} to ${target.slice(0, 6)}...${target.slice(-4)} (policy v${receipt.policyVersion})`,
    hash: receipt.transactionHash,
    status: activityStatus(receipt.status),
    account: profile.accountAddress,
  });
  return receipt;
}

/**
 * Hash-ladder rotation, crash-safe: the new seed is saved (encrypted) before the rotation is
 * signed, and the new key replaces the old one only once the rotation is mined. If the popup
 * closes in between, the next send, rotation or refresh adopts the new key from the chain
 * (freshHashLadderProfile), so the account never ends up controlled by a key the wallet lost.
 */
async function rotateExtensionHashLadderKey(profile: HashLadderProfile, passcode: string) {
  const config = hashLadderRpc(profile);
  return withHashLadderLock(async () => {
    let fresh = await freshHashLadderProfile(profile, passcode);
    await assertHashLadderCanSign(fresh, 0n);
    const newSeed = randomHashLadderSeed();
    fresh = { ...fresh, hashLadder: { ...fresh.hashLadder, pendingRotationSeed: newSeed } };
    await saveExtensionWalletProfile(fresh, passcode);
    const rotated = await rotateHashLadderKey(
      { key: fresh.hashLadder, address: fresh.accountAddress, newSeed },
      config,
      profileJournal(fresh, passcode),
    );
    await recordExtensionActivity({
      type: "security",
      title: "Hash-based key rotation sent",
      detail: `New key v${fresh.keyVersion + 1}, ${MHL1_CAPACITY.toLocaleString("en-US")} signatures`,
      hash: rotated.transactionHash,
      status: "pending",
      account: fresh.accountAddress,
    });
    const receipt = await waitHashLadderReceipt(config, rotated.transactionHash, 90_000);
    if (!receipt) {
      // Still pending: the old key stays installed; the next operation adopts the new one.
      return { receipt: { transactionHash: rotated.transactionHash, status: "pending" }, profile: fresh };
    }
    if (receipt.status !== "0x1") throw new Error("The rotation transaction reverted. The current hash-based key stays in control.");
    const nextProfile: ExtensionPQWalletProfile = {
      ...fresh,
      hashLadder: { seed: rotated.seed, accountKey: rotated.accountKey, journal: fresh.hashLadder.journal },
      currentPublicKeyCommitment: keccak256(rotated.accountKey),
      keyVersion: fresh.keyVersion + 1,
      lastRotationAt: new Date().toISOString(),
      lastRotationTransactionHash: rotated.transactionHash,
    };
    await saveExtensionWalletProfile(nextProfile, passcode);
    return { receipt: { transactionHash: rotated.transactionHash, status: "success" }, profile: nextProfile };
  });
}
