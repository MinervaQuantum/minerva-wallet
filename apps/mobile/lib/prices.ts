import { useEffect, useState } from "react";
import { fetchWalletApiPrices } from "@minerva/evm";

/**
 * MRV price in USD for balances. Read from the Minerva wallet API (one cached figure for every
 * app); if it is unreachable, straight from the public MRV/ETH pool on Robinhood Chain
 * (Dexscreener; no account or address is sent). Mainnet MRV only: testnet coins have no price.
 */
const MAINNET_CHAIN_ID = 77139;
const PAIR_URL =
  "https://api.dexscreener.com/latest/dex/pairs/robinhood/0xf967a79f47a9a82d31f137d201319e997e8237ac39539d977b1657e8c1ce7b7c";
const TTL_MS = 60_000;

export interface MrvPrice {
  usd: number;
  /** Percent change over 24 hours, e.g. 2.1 for +2.1 %. */
  change24h?: number;
  readAt: number;
}

let cached: MrvPrice | undefined;
let inflight: Promise<MrvPrice | undefined> | undefined;

export async function fetchMrvPrice(): Promise<MrvPrice | undefined> {
  if (cached && Date.now() - cached.readAt < TTL_MS) return cached;
  if (inflight) return inflight;
  inflight = (async () => {
    try {
      const api = await fetchWalletApiPrices(MAINNET_CHAIN_ID);
      const mrv = api?.MRV;
      if (mrv && typeof mrv.usd === "number" && mrv.usd > 0) {
        cached = { usd: mrv.usd, change24h: mrv.change24hPct ?? undefined, readAt: Date.now() };
        return cached;
      }
      const response = await fetch(PAIR_URL);
      const body = (await response.json()) as { pairs?: { priceUsd?: string; priceChange?: { h24?: number } }[] };
      const pair = body.pairs?.[0];
      const usd = Number(pair?.priceUsd);
      if (!Number.isFinite(usd) || usd <= 0) return cached;
      cached = { usd, change24h: pair?.priceChange?.h24, readAt: Date.now() };
      return cached;
    } catch {
      return cached;
    } finally {
      inflight = undefined;
    }
  })();
  return inflight;
}

export function useMrvPrice(chainId: number | undefined): MrvPrice | undefined {
  const [price, setPrice] = useState<MrvPrice | undefined>(chainId === MAINNET_CHAIN_ID ? cached : undefined);
  useEffect(() => {
    if (chainId !== MAINNET_CHAIN_ID) {
      setPrice(undefined);
      return;
    }
    let active = true;
    const read = () => {
      void fetchMrvPrice().then((p) => {
        if (active) setPrice(p);
      });
    };
    read();
    const timer = setInterval(read, TTL_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [chainId]);
  return price;
}

/** "$1,234.56", or two significant digits for amounts under a cent. */
export function formatUsd(value: number): string {
  if (value === 0) return "$0.00";
  if (Math.abs(value) < 0.01) return `$${value.toPrecision(2)}`;
  return `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
