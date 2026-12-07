import { Check, Copy, RefreshCw, Shield, type LucideIcon } from "lucide-react";
import type { ExtensionWalletSnapshot } from "../lib/extensionWalletRuntime";
import { shorten, splitBalanceLabel } from "./format";
import { formatUsd, useMrvPrice } from "./usePrices";

export interface BalanceAction {
  label: string;
  Icon: LucideIcon;
  onClick: () => void;
  strong?: boolean;
  disabled?: boolean;
}

/** The gold card: live native balance, key badge, address, block and the quick actions. */
export function BalanceCard({
  snapshot,
  address,
  isHashLadder,
  busy,
  copied,
  onCopy,
  onRefresh,
  actions,
}: {
  snapshot: ExtensionWalletSnapshot | null;
  address?: string;
  isHashLadder: boolean;
  busy: boolean;
  copied: boolean;
  onCopy: () => void;
  onRefresh: () => void;
  actions: BalanceAction[];
}) {
  const { amount, symbol } = splitBalanceLabel(snapshot?.balanceLabel);
  const price = useMrvPrice(snapshot?.chainId);
  const usd = price?.usd != null && snapshot ? (Number(snapshot.balanceWei) / 1e18) * price.usd : undefined;
  return (
    <section aria-label="Balance" className="rounded-[22px] bg-mv-accent text-mv-accent-ink px-3.5 pt-3 pb-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold">Minerva Account</span>
        <span className="flex items-center gap-1">
          <span className="inline-flex items-center gap-1 rounded-full bg-mv-accent-ink text-mv-accent px-2 py-[3px] text-[10px] font-extrabold uppercase tracking-[0.04em]">
            <Shield size={10} strokeWidth={3} />
            {isHashLadder ? "Hash-based key" : snapshot?.readinessLabel ?? "PQ Native"}
          </span>
          <button
            type="button"
            title="Refresh"
            aria-label="Refresh"
            disabled={busy}
            onClick={onRefresh}
            className="-mr-2 w-9 h-9 rounded-[12px] flex items-center justify-center hover:bg-mv-accent-ink/10 disabled:opacity-50"
          >
            <RefreshCw size={15} strokeWidth={2.6} className={busy ? "animate-spin" : ""} />
          </button>
        </span>
      </div>
      <div className="flex items-baseline gap-1.5 min-w-0">
        <span className="font-display font-bold text-[32px] leading-[1.15] tracking-[-1px] truncate">{amount}</span>
        <span className="font-display font-bold text-base shrink-0">{symbol}</span>
      </div>
      {usd !== undefined ? (
        <div className="text-xs font-bold">
          ≈ {formatUsd(usd)}
          {price?.change24hPct != null && usd > 0 ? ` · ${price.change24hPct >= 0 ? "+" : ""}${price.change24hPct.toFixed(2)}% today` : ""}
        </div>
      ) : null}
      <div className="mt-0.5 flex items-center gap-2 text-xs font-bold">
        <button
          type="button"
          disabled={!address}
          onClick={onCopy}
          title="Copy address"
          className="inline-flex items-center gap-1 rounded-full bg-mv-accent-ink/10 hover:bg-mv-accent-ink/20 px-2 py-1 font-mono text-[11px]"
        >
          {shorten(address)}
          {copied ? <Check size={11} strokeWidth={3} /> : <Copy size={11} strokeWidth={2.6} />}
        </button>
        <span className="truncate opacity-80">
          Block #{snapshot?.latestBlock ?? "—"} · {snapshot?.deploymentLabel ?? "Undeployed"}
        </span>
      </div>
      <div className="grid gap-1.5 mt-3" style={{ gridTemplateColumns: `repeat(${actions.length}, minmax(0, 1fr))` }}>
        {actions.map(({ label, Icon, onClick, strong, disabled }) => (
          <button
            key={label}
            type="button"
            onClick={onClick}
            disabled={disabled}
            className={`flex flex-col items-center justify-center gap-1 min-h-[52px] rounded-[14px] text-[11px] font-bold disabled:opacity-40 ${
              strong ? "bg-mv-accent-ink text-mv-accent hover:brightness-125" : "bg-mv-accent-ink/10 text-mv-accent-ink hover:bg-mv-accent-ink/20"
            }`}
          >
            <Icon size={18} strokeWidth={2.4} />
            {label}
          </button>
        ))}
      </div>
    </section>
  );
}
