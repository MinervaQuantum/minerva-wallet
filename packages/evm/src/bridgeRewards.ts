/**
 * Client for the bridge rewards API (bridge/services, served at
 * https://mainnet.minervachain.org/bridge/api/rewards): the liquidity vault on Robinhood Chain,
 * the weekly LP fee share and the referral program. Mainnet only; there is no testnet service.
 *
 * The wallet holds Minerva post-quantum accounts and cannot sign on Robinhood Chain, so this is
 * read-only: deposits, withdrawals and referral setup happen on the bridge web pages.
 * Framework-free so the mobile app, the desktop shell and the extension share it.
 */
import { formatUnits, getAddress } from "viem";

/** Minerva mainnet; kept literal here to avoid an import cycle with ./index. */
const MAINNET_CHAIN_ID = 77139;

export const BRIDGE_REWARDS_API_URL = "https://mainnet.minervachain.org/bridge/api/rewards";
export const BRIDGE_LIQUIDITY_URL = "https://mainnet.minervachain.org/bridge/liquidity";
export const BRIDGE_REFER_URL = "https://mainnet.minervachain.org/bridge/refer";
export const BRIDGE_STATS_URL = "https://mainnet.minervachain.org/bridge/stats";
export const ROBINHOOD_CHAIN_ID = 4663;
/** Withdrawals from the vault unlock this many days after they are requested. */
export const BRIDGE_WITHDRAWAL_DELAY_DAYS = 7;

/** The rewards API for a Minerva network, or undefined where there is none (every testnet). */
export function bridgeRewardsApiUrl(chainId: number | undefined): string | undefined {
  return chainId === MAINNET_CHAIN_ID ? BRIDGE_REWARDS_API_URL : undefined;
}

/** The referral link the bridge page understands; the API's own `link` wins when present. */
export function bridgeReferralLink(address: string): string {
  return `https://mainnet.minervachain.org/bridge/?ref=${address}`;
}

// ---------------------------------------------------------------------------------------------
// Types. Every amount is a decimal string in wei (18 decimals).

export interface BridgeRewardsPayout {
  periodEnd: string;
  amountWei: string;
  tx: string | null;
}

export interface BridgeRewardsDirection {
  count: number;
  volumeWei: string;
  feesWei: string;
  medianSeconds: number | null;
}

export interface BridgeRewardsWeek {
  start: string;
  end: string;
  count: number;
  volumeWei: string;
  feesWei: string;
  lpPaidWei: string;
  referralPaidWei: string;
}

export interface BridgeRewardsStats {
  updatedAt: string;
  vault: {
    address: string;
    chainId: number;
    lpInventoryWei: string;
    protocolInventoryWei: string;
    reservedWei: string;
    queuedWithdrawalsWei: string;
    availableWei: string;
    totalShares: string;
    /** MRV wei per 1e18 shares. */
    shareValueWei: string;
  };
  lpShare: {
    bps: number;
    payer: string;
    intervalSeconds: number;
    countsFrom: string;
    nextPayoutAt: string;
    paidTotalWei: string;
    owedWei: string;
    /** Newest first. */
    payouts: BridgeRewardsPayout[];
  };
  /** Null while the referral program is not configured on the service. */
  referral: {
    bps: number;
    minPayoutWei: string;
    countsFrom: string;
    paidTotalWei: string;
    owedWei: string;
    referrers: number;
    referredTransfers: number;
  } | null;
  transfers: {
    count: number;
    volumeWei: string;
    feesWei: string;
    byDirection: {
      minerva_to_robinhood: BridgeRewardsDirection;
      robinhood_to_minerva: BridgeRewardsDirection;
    };
  };
  /** Up to 12, oldest first. */
  weeks: BridgeRewardsWeek[];
}

export interface BridgeLpPosition {
  address: string;
  shares: string;
  valueWei: string;
  shareOfPoolBps: number;
}

export interface BridgeReferralPayout extends BridgeRewardsPayout {
  status: string;
}

export interface BridgeReferralSummary {
  address: string;
  link: string;
  referredTransfers: number;
  volumeWei: string;
  feesWei: string;
  paidWei: string;
  owedWei: string;
  payouts: BridgeReferralPayout[];
}

// ---------------------------------------------------------------------------------------------
// Parsing. Strict on the fields the wallet shows, so a changed or broken response is reported
// as "unexpected" instead of rendering NaN or a wrong number.

export class BridgeRewardsError extends Error {
  /** HTTP status when the service answered, undefined for network errors and bad bodies. */
  readonly status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "BridgeRewardsError";
    this.status = status;
  }
}

type Json = Record<string, unknown>;

function fail(path: string): never {
  throw new BridgeRewardsError(`The rewards service sent an unexpected response (${path}).`);
}

function obj(value: unknown, path: string): Json {
  if (typeof value !== "object" || value === null || Array.isArray(value)) fail(path);
  return value as Json;
}

function arr(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value)) fail(path);
  return value;
}

/** A non-negative integer as a decimal string; numbers are accepted when they are safe integers. */
function wei(value: unknown, path: string): string {
  if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0) return String(value);
  if (typeof value !== "string" || !/^\d+$/.test(value)) fail(path);
  return value.replace(/^0+(?=\d)/, "");
}

function num(value: unknown, path: string): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) return Number(value);
  fail(path);
}

function numOrNull(value: unknown, path: string): number | null {
  return value === null || value === undefined ? null : num(value, path);
}

function str(value: unknown, path: string): string {
  if (typeof value !== "string") fail(path);
  return value;
}

function strOrNull(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

/** A timestamp the wallet can turn into a Date. */
function time(value: unknown, path: string): string {
  const s = str(value, path);
  if (Number.isNaN(Date.parse(s))) fail(path);
  return s;
}

function parsePayout(value: unknown, path: string): BridgeRewardsPayout {
  const p = obj(value, path);
  return { periodEnd: str(p.periodEnd, `${path}.periodEnd`), amountWei: wei(p.amountWei, `${path}.amountWei`), tx: strOrNull(p.tx) };
}

function parseDirection(value: unknown, path: string): BridgeRewardsDirection {
  const d = obj(value ?? {}, path);
  return {
    count: num(d.count ?? 0, `${path}.count`),
    volumeWei: wei(d.volumeWei ?? "0", `${path}.volumeWei`),
    feesWei: wei(d.feesWei ?? "0", `${path}.feesWei`),
    medianSeconds: numOrNull(d.medianSeconds, `${path}.medianSeconds`),
  };
}

export function parseBridgeRewardsStats(body: unknown): BridgeRewardsStats {
  const root = obj(body, "body");
  const vault = obj(root.vault, "vault");
  const lp = obj(root.lpShare, "lpShare");
  const ref = root.referral === null || root.referral === undefined ? null : obj(root.referral, "referral");
  const transfers = obj(root.transfers ?? {}, "transfers");
  const byDirection = obj(transfers.byDirection ?? {}, "transfers.byDirection");
  return {
    updatedAt: str(root.updatedAt, "updatedAt"),
    vault: {
      address: str(vault.address, "vault.address"),
      chainId: num(vault.chainId, "vault.chainId"),
      lpInventoryWei: wei(vault.lpInventoryWei, "vault.lpInventoryWei"),
      protocolInventoryWei: wei(vault.protocolInventoryWei ?? "0", "vault.protocolInventoryWei"),
      reservedWei: wei(vault.reservedWei ?? "0", "vault.reservedWei"),
      queuedWithdrawalsWei: wei(vault.queuedWithdrawalsWei ?? "0", "vault.queuedWithdrawalsWei"),
      availableWei: wei(vault.availableWei ?? "0", "vault.availableWei"),
      totalShares: wei(vault.totalShares, "vault.totalShares"),
      shareValueWei: wei(vault.shareValueWei, "vault.shareValueWei"),
    },
    lpShare: {
      bps: num(lp.bps, "lpShare.bps"),
      payer: typeof lp.payer === "string" ? lp.payer : "",
      intervalSeconds: num(lp.intervalSeconds ?? 0, "lpShare.intervalSeconds"),
      countsFrom: typeof lp.countsFrom === "string" ? lp.countsFrom : "",
      nextPayoutAt: time(lp.nextPayoutAt, "lpShare.nextPayoutAt"),
      paidTotalWei: wei(lp.paidTotalWei, "lpShare.paidTotalWei"),
      owedWei: wei(lp.owedWei ?? "0", "lpShare.owedWei"),
      payouts: arr(lp.payouts ?? [], "lpShare.payouts").map((p, i) => parsePayout(p, `lpShare.payouts[${i}]`)),
    },
    referral: ref && {
      bps: num(ref.bps, "referral.bps"),
      minPayoutWei: wei(ref.minPayoutWei ?? "0", "referral.minPayoutWei"),
      countsFrom: typeof ref.countsFrom === "string" ? ref.countsFrom : "",
      paidTotalWei: wei(ref.paidTotalWei ?? "0", "referral.paidTotalWei"),
      owedWei: wei(ref.owedWei ?? "0", "referral.owedWei"),
      referrers: num(ref.referrers ?? 0, "referral.referrers"),
      referredTransfers: num(ref.referredTransfers ?? 0, "referral.referredTransfers"),
    },
    transfers: {
      count: num(transfers.count ?? 0, "transfers.count"),
      volumeWei: wei(transfers.volumeWei ?? "0", "transfers.volumeWei"),
      feesWei: wei(transfers.feesWei ?? "0", "transfers.feesWei"),
      byDirection: {
        minerva_to_robinhood: parseDirection(byDirection.minerva_to_robinhood, "transfers.byDirection.minerva_to_robinhood"),
        robinhood_to_minerva: parseDirection(byDirection.robinhood_to_minerva, "transfers.byDirection.robinhood_to_minerva"),
      },
    },
    weeks: arr(root.weeks ?? [], "weeks").map((value, i) => {
      const w = obj(value, `weeks[${i}]`);
      return {
        start: str(w.start, `weeks[${i}].start`),
        end: str(w.end, `weeks[${i}].end`),
        count: num(w.count ?? 0, `weeks[${i}].count`),
        volumeWei: wei(w.volumeWei ?? "0", `weeks[${i}].volumeWei`),
        feesWei: wei(w.feesWei ?? "0", `weeks[${i}].feesWei`),
        lpPaidWei: wei(w.lpPaidWei ?? "0", `weeks[${i}].lpPaidWei`),
        referralPaidWei: wei(w.referralPaidWei ?? "0", `weeks[${i}].referralPaidWei`),
      };
    }),
  };
}

export function parseBridgeLpPosition(body: unknown): BridgeLpPosition {
  const root = obj(body, "body");
  return {
    address: str(root.address, "address"),
    shares: wei(root.shares, "shares"),
    valueWei: wei(root.valueWei, "valueWei"),
    shareOfPoolBps: num(root.shareOfPoolBps, "shareOfPoolBps"),
  };
}

export function parseBridgeReferralSummary(body: unknown): BridgeReferralSummary {
  const root = obj(body, "body");
  const address = str(root.address, "address");
  const link = typeof root.link === "string" && /^https:\/\//.test(root.link) ? root.link : bridgeReferralLink(address);
  return {
    address,
    link,
    referredTransfers: num(root.referredTransfers ?? 0, "referredTransfers"),
    volumeWei: wei(root.volumeWei ?? "0", "volumeWei"),
    feesWei: wei(root.feesWei ?? "0", "feesWei"),
    paidWei: wei(root.paidWei ?? "0", "paidWei"),
    owedWei: wei(root.owedWei ?? "0", "owedWei"),
    payouts: arr(root.payouts ?? [], "payouts").map((value, i) => {
      const p = obj(value, `payouts[${i}]`);
      return { ...parsePayout(p, `payouts[${i}]`), status: typeof p.status === "string" ? p.status : "" };
    }),
  };
}

// ---------------------------------------------------------------------------------------------
// Fetching. Unlike the wallet API these throw: the Earn screen keeps its last data and offers a
// retry, so it needs to know that a refresh failed.

export interface BridgeRewardsFetchOptions {
  fetchImpl?: (url: string, init?: { signal?: AbortSignal; headers?: Record<string, string> }) => Promise<{
    ok: boolean;
    status: number;
    json: () => Promise<unknown>;
  }>;
  timeoutMs?: number;
  baseUrl?: string;
}

async function getRewardsJson(path: string, options: BridgeRewardsFetchOptions): Promise<unknown> {
  const base = (options.baseUrl ?? BRIDGE_REWARDS_API_URL).replace(/\/+$/, "");
  const fetchImpl = options.fetchImpl ?? (globalThis.fetch as unknown as NonNullable<BridgeRewardsFetchOptions["fetchImpl"]>);
  const controller = typeof AbortController === "function" ? new AbortController() : undefined;
  const timer = controller ? setTimeout(() => controller.abort(), options.timeoutMs ?? 10_000) : undefined;
  let response: Awaited<ReturnType<NonNullable<BridgeRewardsFetchOptions["fetchImpl"]>>>;
  try {
    response = await fetchImpl(`${base}${path}`, { signal: controller?.signal, headers: { accept: "application/json" } });
  } catch {
    throw new BridgeRewardsError("The rewards service could not be reached. Check your connection and try again.");
  } finally {
    if (timer) clearTimeout(timer);
  }
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    body = undefined;
  }
  if (!response.ok) {
    const detail = body && typeof body === "object" && typeof (body as Json).error === "string" ? String((body as Json).error) : undefined;
    throw new BridgeRewardsError(detail ?? `The rewards service answered HTTP ${response.status}.`, response.status);
  }
  return body;
}

export async function fetchBridgeRewardsStats(options: BridgeRewardsFetchOptions = {}): Promise<BridgeRewardsStats> {
  return parseBridgeRewardsStats(await getRewardsJson("/stats", options));
}

export async function fetchBridgeLpPosition(address: string, options: BridgeRewardsFetchOptions = {}): Promise<BridgeLpPosition> {
  return parseBridgeLpPosition(await getRewardsJson(`/lp/${encodeURIComponent(address)}`, options));
}

export async function fetchBridgeReferralSummary(address: string, options: BridgeRewardsFetchOptions = {}): Promise<BridgeReferralSummary> {
  return parseBridgeReferralSummary(await getRewardsJson(`/referrals/${encodeURIComponent(address)}`, options));
}

// ---------------------------------------------------------------------------------------------
// The Robinhood Chain address the user earns with.

export type RobinhoodAddressCheck =
  | { ok: true; address: string }
  | { ok: false; reason: "empty" | "format" | "zero" | "own-account"; message: string };

export const OWN_ACCOUNT_ADDRESS_MESSAGE =
  "This is one of your Minerva accounts. Minerva accounts cannot receive or sign on Robinhood Chain. Use a MetaMask or other Robinhood Chain address.";

/**
 * Checks a Robinhood Chain address typed or pasted by the user: 0x and 40 hex digits, any case
 * (the checksum is not enforced). `ownAddresses` are the wallet's Minerva accounts, which are
 * refused: they are 0x addresses too, but no key for them exists on Robinhood Chain.
 */
export function checkRobinhoodAddress(input: string, ownAddresses: readonly (string | undefined | null)[] = []): RobinhoodAddressCheck {
  const value = input.trim();
  if (!value) return { ok: false, reason: "empty", message: "Enter a Robinhood Chain address." };
  if (!/^0x[0-9a-fA-F]{40}$/.test(value)) {
    return { ok: false, reason: "format", message: "That is not a Robinhood Chain address. It starts with 0x, followed by 40 letters and digits." };
  }
  const lower = value.toLowerCase();
  if (/^0x0{40}$/.test(lower)) return { ok: false, reason: "zero", message: "That is the empty address. Nobody can receive with it." };
  if (ownAddresses.some((a) => typeof a === "string" && a.toLowerCase() === lower)) {
    return { ok: false, reason: "own-account", message: OWN_ACCOUNT_ADDRESS_MESSAGE };
  }
  return { ok: true, address: getAddress(lower) };
}

// ---------------------------------------------------------------------------------------------
// Formatting for the Earn screen.

function groupThousands(whole: string): string {
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/**
 * A wei amount as MRV for display: thousands grouped, at most `maxDecimals` decimals, trailing
 * zeros dropped (rounded down, so a balance is never overstated). Tiny non-zero amounts show as
 * "<0.01". Invalid input gives "—".
 */
export function formatRewardsMrv(value: string | bigint, maxDecimals = 2): string {
  let amount: bigint;
  try {
    amount = typeof value === "bigint" ? value : BigInt(value);
  } catch {
    return "—";
  }
  if (amount < 0n) return "—";
  const [whole = "0", fraction = ""] = formatUnits(amount, 18).split(".");
  const cut = fraction.slice(0, maxDecimals).replace(/0+$/, "");
  if (amount > 0n && whole === "0" && !cut) return maxDecimals > 0 ? `<0.${"0".repeat(maxDecimals - 1)}1` : "<1";
  return cut ? `${groupThousands(whole)}.${cut}` : groupThousands(whole);
}

/** Basis points as a percentage: 5000 → "50%", 1234 → "12.34%", 0.4 → "<0.01%". */
export function formatBps(bps: number): string {
  if (!Number.isFinite(bps) || bps < 0) return "—";
  if (bps === 0) return "0%";
  if (bps < 1) return "<0.01%";
  const pct = (Math.floor(bps) / 100).toFixed(2).replace(/\.?0+$/, "");
  return `${pct}%`;
}

/** "Thu 11 Dec, 01:00" in the device's locale and time zone. Invalid input gives "—". */
export function formatPayoutTime(iso: string, locale?: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  try {
    return date.toLocaleString(locale, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  } catch {
    return date.toISOString().slice(0, 16).replace("T", " ") + " UTC";
  }
}

export interface BridgePoolSummary {
  /** MRV the LPs have in the vault. */
  lpInVault: string;
  /** MRV one whole share is worth. */
  shareValue: string;
  /** MRV paid to LPs since the fee share started. */
  paidToLps: string;
  /** Next weekly payout, local date and time. */
  nextPayout: string;
  /** Share of each bridge fee that goes to LPs, e.g. "50%". */
  lpFeeShare: string;
  /** Share of the bridge fee a referrer earns, e.g. "10%"; undefined without a referral program. */
  referralFeeShare?: string;
  /** Minimum owed before a referral payout is sent, in MRV; undefined when there is none. */
  referralMinPayout?: string;
}

export function summarizeBridgePool(stats: BridgeRewardsStats, locale?: string): BridgePoolSummary {
  return {
    lpInVault: formatRewardsMrv(stats.vault.lpInventoryWei),
    shareValue: formatRewardsMrv(stats.vault.shareValueWei, 6),
    paidToLps: formatRewardsMrv(stats.lpShare.paidTotalWei),
    nextPayout: formatPayoutTime(stats.lpShare.nextPayoutAt, locale),
    lpFeeShare: formatBps(stats.lpShare.bps),
    referralFeeShare: stats.referral ? formatBps(stats.referral.bps) : undefined,
    referralMinPayout: stats.referral && BigInt(stats.referral.minPayoutWei) > 0n ? formatRewardsMrv(stats.referral.minPayoutWei) : undefined,
  };
}

export interface BridgeLpPositionSummary {
  hasDeposit: boolean;
  shares: string;
  value: string;
  shareOfPool: string;
}

export function summarizeLpPosition(position: BridgeLpPosition): BridgeLpPositionSummary {
  return {
    hasDeposit: BigInt(position.shares) > 0n,
    shares: formatRewardsMrv(position.shares, 4),
    value: formatRewardsMrv(position.valueWei, 4),
    shareOfPool: formatBps(position.shareOfPoolBps),
  };
}
