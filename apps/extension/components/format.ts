import { chainConfig, type SupportedChainId } from "@minerva/evm";

export function shorten(addr?: string): string {
  return addr ? `${addr.slice(0, 6)}…${addr.slice(-4)}` : "—";
}

export function explorerBase(chainId?: number): string | null {
  try {
    return chainId ? chainConfig(chainId as SupportedChainId).blockExplorers?.default.url ?? null : null;
  } catch {
    return null;
  }
}

/** "12.5 MRV" → { amount: "12.5", symbol: "MRV" }. Labels without a symbol keep it empty. */
export function splitBalanceLabel(label?: string): { amount: string; symbol: string } {
  if (!label) return { amount: "—", symbol: "MRV" };
  const i = label.lastIndexOf(" ");
  return i > 0 ? { amount: label.slice(0, i), symbol: label.slice(i + 1) } : { amount: label, symbol: "" };
}

/** Opens a page of the options UI in a new tab (connected apps, settings, the full wallet…). */
export function openOptions(page: string) {
  const url = chrome.runtime.getURL(`options.html?page=${page}`);
  chrome.tabs?.create?.({ url });
}
