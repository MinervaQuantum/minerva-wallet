// Live test of the wallet core's hash-ladder module against a devnet with the
// minervaHashLadder fork active: create, fund, send, the no-re-signing rule
// (a journaled nonce is rebroadcast, never re-signed), rotation with self-deployment,
// and refusal to sign with a rotated-out key.
import { type Hex } from "viem";
import {
  MINERVA_DEVNET_PQ_SEED,
  deriveMinervaPQAccountAddress,
  generateMLDSA65KeyPair,
  signMinervaPQTxV1,
} from "@minervaquantum/pq-native-tx";
import { requestMinervaDevnetFaucet } from "../src/index";
import {
  HashLadderPendingError,
  createHashLadderAccount,
  findRotatedHashLadderKey,
  randomHashLadderSeed,
  isHashLadderActive,
  memoryHashLadderJournal,
  readHashLadderStatus,
  rotateHashLadderKey,
  sendHashLadderCall,
  waitHashLadderReceipt,
} from "../src/hashLadder";

// Devnet by default; MINERVA_CHAIN_ID=77138 runs it on the public testnet (funded by the faucet).
const config = {
  chainId: Number(process.env.MINERVA_CHAIN_ID ?? 77137),
  rpcUrl: process.env.MINERVA_RPC_URL ?? (process.env.MINERVA_CHAIN_ID === "77138" ? "https://testnet.minervachain.org/rpc" : "http://127.0.0.1:18545"),
};
const target = "0x000000000000000000000000000000000000dEaD" as Hex;
const log = (m: string) => console.log(`[wallet-hash-ladder] ${m}`);
const fail = (m: string): never => { console.error(`[wallet-hash-ladder] FAIL: ${m}`); process.exit(1); };
const rpc = async <T>(method: string, params: unknown[] = []) => {
  const r = await fetch(config.rpcUrl, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) });
  const p = (await r.json()) as { result?: T; error?: { message: string } };
  if (p.error) throw new Error(p.error.message);
  return p.result as T;
};
const confirm = async (hash: Hex, label: string) => {
  const r = await waitHashLadderReceipt(config, hash);
  if (!r || r.status !== "0x1") fail(`${label}: ${hash} did not succeed`);
  log(`${label}: confirmed in block ${Number(r!.blockNumber)}`);
};

while (!(await isHashLadderActive(config)).active) await new Promise((r) => setTimeout(r, 1000));
log("fork active on the devnet");

const journal = memoryHashLadderJournal();
const acct = createHashLadderAccount();
let key = { seed: acct.seed, accountKey: acct.accountKey };
log(`new hash-ladder account ${acct.address}`);

if (config.chainId === 77138) {
  // Testnet: the public faucet funds the account (no deployment: it is a hash-ladder account).
  const receipt = await requestMinervaDevnetFaucet(acct.address, { chainId: 77138 });
  const hash = (receipt as { hash?: Hex; transactionHash?: Hex }).hash ?? (receipt as { transactionHash?: Hex }).transactionHash;
  if (!hash) fail(`faucet returned no transaction: ${JSON.stringify(receipt)}`);
  await confirm(hash!, "funded by the testnet faucet");
} else {
  // Devnet: fund it from the prefunded devnet ML-DSA account.
  const funder = generateMLDSA65KeyPair(MINERVA_DEVNET_PQ_SEED);
  const funderAddr = deriveMinervaPQAccountAddress(funder.publicKey);
  const fnonce = BigInt(await rpc<Hex>("eth_getTransactionCount", [funderAddr, "pending"]));
  const fund = signMinervaPQTxV1({ chainId: 77137, nonce: fnonce, gasTipCap: 1_000_000_000n, gasFeeCap: 4_000_000_000n, gas: 60_000n, to: acct.address, value: 10n ** 18n, pqPublicKey: funder.publicKey, pqPrivateKey: funder.privateKey });
  await confirm(await rpc<Hex>("minerva_sendRawPQTransaction", [fund.rawTransaction]), "funded");
}

// Two sends.
for (const i of [1, 2]) {
  const s = await sendHashLadderCall({ key, address: acct.address, to: target, valueWei: 1000n, gas: 60_000n }, config, journal);
  await confirm(s.transactionHash, `send ${i} (nonce ${s.nonce}, leaf ${s.leaf})`);
}

// No re-signing: pretend the next nonce was signed earlier and its transaction dropped.
// The journaled bytes must be rebroadcast, and nothing new signed.
{
  const status = await readHashLadderStatus(config, acct.address, key.accountKey);
  const scratch = memoryHashLadderJournal();
  const first = await sendHashLadderCall({ key, address: acct.address, to: target, valueWei: 7n, gas: 60_000n }, config, scratch);
  await confirm(first.transactionHash, `send 3 (nonce ${status.nonce})`);
  // Now ask the original journal (which does not know nonce 3) for the next send: it signs nonce 4.
  // Then simulate the dangerous case on nonce 4 by journaling first and calling again.
  const s4 = await sendHashLadderCall({ key, address: acct.address, to: target, valueWei: 8n, gas: 60_000n }, config, journal);
  let refused = false;
  try {
    // Same nonce while s4 is pending: the module must rebroadcast, not re-sign.
    const pendingNonce = s4.nonce;
    const status2 = await readHashLadderStatus(config, acct.address, key.accountKey);
    if (status2.nonce === pendingNonce) {
      await sendHashLadderCall({ key, address: acct.address, to: target, valueWei: 999n, gas: 60_000n }, config, journal);
    } else {
      // The pending nonce already counts s4; force the check by journaling the next nonce ourselves.
      await journal.put(config.chainId, acct.address, status2.nonce, (await journal.get(config.chainId, acct.address, pendingNonce))!);
      await sendHashLadderCall({ key, address: acct.address, to: target, valueWei: 999n, gas: 60_000n }, config, journal);
    }
  } catch (e) {
    if (e instanceof HashLadderPendingError) refused = true;
    else throw e;
  }
  if (!refused) fail("a journaled nonce was re-signed");
  log("journaled nonce: rebroadcast, not re-signed");
  await confirm(s4.transactionHash, `send 4 (nonce ${s4.nonce})`);
}

// Rotation: self-deploys through the factory, then installs a new key. The wallet "crashes"
// right after broadcasting: it kept only the seed it saved beforehand and the journal, and
// must recover the installed key from the chain.
const before = await readHashLadderStatus(config, acct.address, key.accountKey);
const journaled: bigint[] = [];
const base = memoryHashLadderJournal();
const tracking = { get: base.get, put: (c: number, a: Hex, n: bigint, raw: Hex) => { journaled.push(n); return base.put(c, a, n, raw); } };
const savedSeed = randomHashLadderSeed();
const rotated = await rotateHashLadderKey({ key, address: acct.address, newSeed: savedSeed }, config, tracking);
await confirm(rotated.transactionHash, "rotated (deployed first)");
const recovered = await findRotatedHashLadderKey(config, acct.address, savedSeed, journaled);
if (!recovered || recovered.accountKey.toLowerCase() !== rotated.accountKey.toLowerCase()) fail("could not recover the rotated key from the saved seed and journal");
log(`after a simulated crash, the installed key was recovered from the saved seed and journal nonces [${journaled.join(", ")}]`);
const oldKey = key;
key = { seed: rotated.seed, accountKey: rotated.accountKey };
const after = await readHashLadderStatus(config, acct.address, key.accountKey);
if (!after.deployed || !after.isControlKey || after.policyVersion !== 1) fail(`status after rotation ${JSON.stringify(after, (_, v) => (typeof v === "bigint" ? v.toString() : v))}`);
log(`new key: startNonce ${after.startNonce}, signatures left ${after.signaturesLeft}, policy version ${after.policyVersion} (was nonce ${before.nonce})`);
const s5 = await sendHashLadderCall({ key, address: acct.address, to: target, valueWei: 1n, gas: 60_000n }, config, journal);
await confirm(s5.transactionHash, `send with the new key (leaf ${s5.leaf})`);
try {
  await sendHashLadderCall({ key: oldKey, address: acct.address, to: target, valueWei: 1n, gas: 60_000n }, config, journal);
  fail("the rotated-out key signed");
} catch (e) {
  if (!/no longer the account's control key/.test(String((e as Error).message))) throw e;
  log("rotated-out key: refused before signing");
}
log("PASS");
