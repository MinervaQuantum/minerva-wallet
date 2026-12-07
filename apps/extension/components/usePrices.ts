import { useEffect, useState } from "react";
import { fetchWalletApiPrices, type WalletApiPrice } from "@minerva/evm";

/** MRV in USD from the Minerva wallet API, refreshed every minute; undefined off mainnet or when unreachable. */
export function useMrvPrice(chainId: number | undefined): WalletApiPrice | undefined {
  const [price, setPrice] = useState<WalletApiPrice | undefined>();
  useEffect(() => {
    let active = true;
    const read = () => {
      void fetchWalletApiPrices(chainId).then((prices) => {
        if (active) setPrice(prices?.MRV && typeof prices.MRV.usd === "number" ? prices.MRV : undefined);
      });
    };
    read();
    const timer = setInterval(read, 60_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [chainId]);
  return price;
}

export function formatUsd(value: number): string {
  if (value === 0) return "$0.00";
  if (Math.abs(value) < 0.01) return `$${value.toPrecision(2)}`;
  return `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
