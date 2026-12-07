import {
  BRIDGE_REWARDS_API_URL,
  BridgeRewardsError,
  OWN_ACCOUNT_ADDRESS_MESSAGE,
  bridgeRewardsApiUrl,
  checkRobinhoodAddress,
  fetchBridgeLpPosition,
  fetchBridgeReferralSummary,
  fetchBridgeRewardsStats,
  formatBps,
  formatPayoutTime,
  formatRewardsMrv,
  parseBridgeLpPosition,
  parseBridgeReferralSummary,
  parseBridgeRewardsStats,
  summarizeBridgePool,
  summarizeLpPosition,
  type BridgeRewardsFetchOptions,
} from "./bridgeRewards";

function expect(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function expectThrows(fn: () => unknown, pattern: RegExp, message: string) {
  try {
    fn();
  } catch (error) {
    if (error instanceof Error && pattern.test(error.message)) return;
    throw new Error(`${message}: wrong error ${String(error)}`);
  }
  throw new Error(message);
}

const E18 = 10n ** 18n;

const statsBody = {
  updatedAt: "2026-12-07T10:00:00.000Z",
  vault: {
    address: "0x1111111111111111111111111111111111111111",
    chainId: 4663,
    lpInventoryWei: (12_345n * E18 + 678n * 10n ** 15n).toString(),
    protocolInventoryWei: "0",
    reservedWei: "0",
    queuedWithdrawalsWei: "0",
    availableWei: (12_345n * E18).toString(),
    totalShares: (12_000n * E18).toString(),
    shareValueWei: "1028806584362139917",
  },
  lpShare: {
    bps: 5000,
    payer: "0x2222222222222222222222222222222222222222",
    intervalSeconds: 604800,
    countsFrom: "2026-12-04T00:00:00Z",
    nextPayoutAt: "2026-12-10T00:00:00Z",
    paidTotalWei: (345n * E18).toString(),
    owedWei: "0",
    payouts: [{ periodEnd: "2026-12-04T00:00:00Z", amountWei: (345n * E18).toString(), tx: "0xabc" }],
  },
  referral: { bps: 1000, minPayoutWei: E18.toString(), countsFrom: "2026-12-04T00:00:00Z", paidTotalWei: "0", owedWei: "5", referrers: 3, referredTransfers: 7 },
  transfers: {
    count: 40,
    volumeWei: (100_000n * E18).toString(),
    feesWei: (300n * E18).toString(),
    byDirection: {
      minerva_to_robinhood: { count: 10, volumeWei: "1", feesWei: "1", medianSeconds: 3600 },
      robinhood_to_minerva: { count: 30, volumeWei: "2", feesWei: "2", medianSeconds: null },
    },
  },
  weeks: [{ start: "2026-11-27T00:00:00Z", end: "2026-12-04T00:00:00Z", count: 40, volumeWei: "1", feesWei: "1", lpPaidWei: "1", referralPaidWei: "0" }],
};

// Network selection: mainnet only.
expect(bridgeRewardsApiUrl(77139) === BRIDGE_REWARDS_API_URL, "mainnet has the rewards API");
expect(bridgeRewardsApiUrl(77138) === undefined, "testnet has no rewards API");
expect(bridgeRewardsApiUrl(undefined) === undefined, "unknown network has no rewards API");

// Stats parsing.
{
  const stats = parseBridgeRewardsStats(statsBody);
  expect(stats.vault.lpInventoryWei === statsBody.vault.lpInventoryWei, "vault LP inventory kept");
  expect(stats.lpShare.payouts.length === 1 && stats.lpShare.payouts[0]?.tx === "0xabc", "payouts kept");
  expect(stats.transfers.byDirection.robinhood_to_minerva.medianSeconds === null, "null median kept");
  expect(stats.weeks.length === 1, "weeks kept");

  const summary = summarizeBridgePool(stats, "en-GB");
  expect(summary.lpInVault === "12,345.67", `LP in vault: ${summary.lpInVault}`);
  expect(summary.shareValue === "1.028806", `share value: ${summary.shareValue}`);
  expect(summary.paidToLps === "345", `paid to LPs: ${summary.paidToLps}`);
  expect(summary.lpFeeShare === "50%" && summary.referralFeeShare === "10%", "fee shares");
  expect(summary.referralMinPayout === "1", "referral minimum payout");
  expect(summary.nextPayout !== "—" && summary.nextPayout.length > 0, "next payout formatted");

  // The service sends referral: null while the referral program is not configured.
  const noReferral = parseBridgeRewardsStats({ ...statsBody, referral: null });
  const noReferralSummary = summarizeBridgePool(noReferral);
  expect(noReferral.referral === null && noReferralSummary.referralFeeShare === undefined && noReferralSummary.referralMinPayout === undefined, "null referral tolerated");
  // Counts from Postgres may arrive as numeric strings.
  expect(parseBridgeRewardsStats({ ...statsBody, transfers: { ...statsBody.transfers, count: "40" } }).transfers.count === 40, "numeric string count accepted");

  // Optional blocks may be missing; required numbers may not.
  const minimal = parseBridgeRewardsStats({ ...statsBody, transfers: undefined, weeks: undefined });
  expect(minimal.transfers.count === 0 && minimal.weeks.length === 0, "missing transfers and weeks default to empty");
  expectThrows(() => parseBridgeRewardsStats({ ...statsBody, vault: { ...statsBody.vault, lpInventoryWei: "12.5" } }), /vault\.lpInventoryWei/, "decimal wei rejected");
  expectThrows(() => parseBridgeRewardsStats({ ...statsBody, vault: { ...statsBody.vault, shareValueWei: -1 } }), /shareValueWei/, "negative wei rejected");
  expectThrows(() => parseBridgeRewardsStats({ ...statsBody, lpShare: { ...statsBody.lpShare, nextPayoutAt: "soon" } }), /nextPayoutAt/, "bad date rejected");
  expectThrows(() => parseBridgeRewardsStats({ ...statsBody, lpShare: undefined }), /lpShare/, "missing lpShare rejected");
  expectThrows(() => parseBridgeRewardsStats(null), /body/, "null body rejected");
  expectThrows(() => parseBridgeRewardsStats([]), /body/, "array body rejected");
}

// LP position.
{
  const address = "0x3333333333333333333333333333333333333333";
  const position = parseBridgeLpPosition({ address, shares: (2n * E18).toString(), valueWei: "2057613168724279834", shareOfPoolBps: 1.6 });
  const summary = summarizeLpPosition(position);
  expect(summary.hasDeposit, "position with shares has a deposit");
  expect(summary.shares === "2" && summary.value === "2.0576", `position summary: ${JSON.stringify(summary)}`);
  expect(summary.shareOfPool === "0.01%", `share of pool: ${summary.shareOfPool}`);
  const empty = summarizeLpPosition(parseBridgeLpPosition({ address, shares: "0", valueWei: "0", shareOfPoolBps: 0 }));
  expect(!empty.hasDeposit && empty.value === "0" && empty.shareOfPool === "0%", "empty position");
  expectThrows(() => parseBridgeLpPosition({ address, shares: "abc", valueWei: "0", shareOfPoolBps: 0 }), /shares/, "bad shares rejected");
}

// Referral summary.
{
  const address = "0x4444444444444444444444444444444444444444";
  const summary = parseBridgeReferralSummary({
    address,
    link: `https://mainnet.minervachain.org/bridge/?ref=${address}`,
    referredTransfers: 2,
    volumeWei: "10",
    feesWei: "3",
    paidWei: "0",
    owedWei: "1",
    payouts: [{ periodEnd: "2026-12-04T00:00:00Z", amountWei: "1", tx: null, status: "pending" }],
  });
  expect(summary.link.endsWith(address) && summary.referredTransfers === 2, "referral summary kept");
  expect(summary.payouts[0]?.status === "pending" && summary.payouts[0]?.tx === null, "referral payout kept");
  const unsafeLink = parseBridgeReferralSummary({ address, link: "javascript:alert(1)", referredTransfers: 0, volumeWei: "0", feesWei: "0", paidWei: "0", owedWei: "0", payouts: [] });
  expect(unsafeLink.link === `https://mainnet.minervachain.org/bridge/?ref=${address}`, "a non-https link is replaced by the known link");
}

// Address checks.
{
  const own = ["0xAbCdEf0000000000000000000000000000000001", undefined];
  const ok = checkRobinhoodAddress("  0xabcdef0000000000000000000000000000000002 ", own);
  expect(ok.ok && ok.address === "0xaBcDef0000000000000000000000000000000002", `valid address normalised: ${JSON.stringify(ok)}`);
  const badChecksum = checkRobinhoodAddress("0xaBcDeF0000000000000000000000000000000002");
  expect(badChecksum.ok, "mixed case with a wrong checksum is still accepted");
  const mine = checkRobinhoodAddress("0xabcdef0000000000000000000000000000000001", own);
  expect(!mine.ok && mine.reason === "own-account" && mine.message === OWN_ACCOUNT_ADDRESS_MESSAGE, "own Minerva account refused");
  expect(!mine.ok && !/stake|staking|yield|apy|apr/i.test(mine.message), "copy avoids banned words");
  const empty = checkRobinhoodAddress("   ");
  expect(!empty.ok && empty.reason === "empty", "empty refused");
  for (const bad of ["0x123", "abcdef0000000000000000000000000000000002ab", "0xzzcdef0000000000000000000000000000000002", "0xabcdef00000000000000000000000000000000021"]) {
    const result = checkRobinhoodAddress(bad);
    expect(!result.ok && result.reason === "format", `bad format refused: ${bad}`);
  }
  const zero = checkRobinhoodAddress(`0x${"0".repeat(40)}`);
  expect(!zero.ok && zero.reason === "zero", "zero address refused");
}

// Formatting.
expect(formatRewardsMrv("0") === "0", "zero MRV");
expect(formatRewardsMrv("1") === "<0.01", "dust MRV");
expect(formatRewardsMrv((1_234_567n * E18 + 999n * 10n ** 15n).toString()) === "1,234,567.99", "rounds down, groups thousands");
expect(formatRewardsMrv(E18 / 2n, 4) === "0.5", "drops trailing zeros");
expect(formatRewardsMrv("nope") === "—" && formatRewardsMrv(-1n) === "—", "invalid MRV");
expect(formatBps(5000) === "50%" && formatBps(1234) === "12.34%" && formatBps(10_000) === "100%" && formatBps(1050) === "10.5%", "bps");
expect(formatBps(0) === "0%" && formatBps(0.5) === "<0.01%" && formatBps(Number.NaN) === "—", "bps edges");
expect(formatPayoutTime("not a date") === "—", "bad payout time");

// Fetching (mocked).
{
  const calls: string[] = [];
  const respond = (status: number, body: unknown): BridgeRewardsFetchOptions["fetchImpl"] =>
    async (url) => {
      calls.push(url);
      return { ok: status >= 200 && status < 300, status, json: async () => body };
    };

  const stats = await fetchBridgeRewardsStats({ fetchImpl: respond(200, statsBody) });
  expect(stats.lpShare.bps === 5000 && calls.at(-1) === `${BRIDGE_REWARDS_API_URL}/stats`, "stats fetched from /stats");

  const lp = await fetchBridgeLpPosition("0x3333333333333333333333333333333333333333", {
    fetchImpl: respond(200, { address: "0x3333333333333333333333333333333333333333", shares: "0", valueWei: "0", shareOfPoolBps: 0 }),
  });
  expect(lp.shares === "0" && calls.at(-1) === `${BRIDGE_REWARDS_API_URL}/lp/0x3333333333333333333333333333333333333333`, "lp fetched from /lp/<address>");

  try {
    await fetchBridgeReferralSummary("0xbad", { fetchImpl: respond(400, { error: "invalid address" }) });
    throw new Error("400 should throw");
  } catch (error) {
    expect(error instanceof BridgeRewardsError && error.status === 400 && error.message === "invalid address", `400 error surfaced: ${String(error)}`);
  }
  expect(calls.at(-1) === `${BRIDGE_REWARDS_API_URL}/referrals/0xbad`, "referrals fetched from /referrals/<address>");

  try {
    await fetchBridgeRewardsStats({ fetchImpl: respond(502, "<html>") });
    throw new Error("502 should throw");
  } catch (error) {
    expect(error instanceof BridgeRewardsError && error.status === 502 && /HTTP 502/.test(error.message), `5xx error surfaced: ${String(error)}`);
  }

  try {
    await fetchBridgeRewardsStats({
      fetchImpl: async () => {
        throw new TypeError("Failed to fetch");
      },
    });
    throw new Error("network error should throw");
  } catch (error) {
    expect(error instanceof BridgeRewardsError && error.status === undefined && /could not be reached/.test(error.message), `network error surfaced: ${String(error)}`);
  }

  try {
    await fetchBridgeRewardsStats({ fetchImpl: respond(200, { hello: "world" }) });
    throw new Error("bad body should throw");
  } catch (error) {
    expect(error instanceof BridgeRewardsError && /unexpected response/.test(error.message), `bad body surfaced: ${String(error)}`);
  }
}

console.log("[minerva-evm] bridge rewards ok");
