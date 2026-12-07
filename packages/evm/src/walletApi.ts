/**
 * Client for the Minerva wallet API (network/services/wallet-api): prices and pre-signing
 * simulation. Deployed for mainnet only, at https://mainnet.minervachain.org/api/wallet.
 * Every call is best effort: on any failure it resolves to undefined and the wallet carries on
 * with its own checks, so the service can never block or approve a transaction by itself.
 */
/** Minerva mainnet; kept literal here to avoid an import cycle with ./index. */
const MAINNET_CHAIN_ID = 77139;

export const MINERVA_MAINNET_WALLET_API_URL = "https://mainnet.minervachain.org/api/wallet";

export function walletApiUrl(chainId: number | undefined): string | undefined {
  return chainId === MAINNET_CHAIN_ID ? MINERVA_MAINNET_WALLET_API_URL : undefined;
}

export interface WalletApiPrice {
  usd: number | null;
  change24hPct?: number | null;
  stale?: boolean;
  readAt?: string;
}

export interface WalletApiBalanceChange {
  asset: string;
  symbol: string;
  decimals: number;
  /** Signed integer string in the token's smallest unit. */
  delta: string;
  formatted: string;
  direction: "in" | "out";
}

export interface WalletApiRisk {
  id: string;
  severity: "danger" | "warning" | "info";
  title: string;
  detail: string;
}

export interface WalletApiSimulation {
  mode: "prestate-diff" | "call-tracer" | "basic";
  success: boolean;
  revert: string | null;
  gasEstimate?: string;
  balanceChanges: WalletApiBalanceChange[];
  risk: WalletApiRisk[];
  bridge?: { destinationChain?: string; remoteRecipient?: string; amountAfterFeeWei?: string };
  disclaimer?: string;
}

async function getJson<T>(url: string, init: RequestInit | undefined, timeoutMs: number): Promise<T | undefined> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    if (!response.ok) return undefined;
    return (await response.json()) as T;
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}

/** Live USD prices by symbol (MRV, ETH). Undefined when the chain has no API or it is unreachable. */
export async function fetchWalletApiPrices(chainId: number | undefined): Promise<Record<string, WalletApiPrice> | undefined> {
  const base = walletApiUrl(chainId);
  if (!base) return undefined;
  const body = await getJson<{ prices?: Record<string, WalletApiPrice> }>(`${base}/v1/prices`, undefined, 8_000);
  return body?.prices;
}

/**
 * Simulates a transaction against the latest block and returns predicted balance changes and
 * risk flags. Advisory only: the wallet's own review checks still decide what can be signed.
 */
export async function simulateWithWalletApi(
  chainId: number | undefined,
  tx: { from: string; to: string; valueWei?: bigint | string; data?: string },
): Promise<WalletApiSimulation | undefined> {
  const base = walletApiUrl(chainId);
  if (!base) return undefined;
  const value = tx.valueWei === undefined ? "0x0" : `0x${BigInt(tx.valueWei).toString(16)}`;
  const body = await getJson<WalletApiSimulation>(
    `${base}/v1/simulate`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chainId, from: tx.from, to: tx.to, value, data: tx.data ?? "0x" }),
    },
    12_000,
  );
  if (!body || !Array.isArray(body.risk) || !Array.isArray(body.balanceChanges)) return undefined;
  return body;
}
