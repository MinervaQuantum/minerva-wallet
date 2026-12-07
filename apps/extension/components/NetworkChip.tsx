import { ChevronDown } from "lucide-react";
import type { SelectableNetwork } from "../lib/extensionNetwork";

/** "Minerva Testnet" → "Testnet"; the mainnet, named just "Minerva", reads "Mainnet". */
function shortName(network: SelectableNetwork): string {
  const rest = network.name.replace(/^Minerva\s*/i, "");
  return rest || (network.testnet ? network.name : "Mainnet");
}

/** Network switcher: a chip that wraps the native select, so keyboard and screen readers work. */
export function NetworkChip({
  chainId,
  networks,
  disabled,
  onChange,
}: {
  chainId: number;
  networks: SelectableNetwork[];
  disabled: boolean;
  onChange: (chainId: number) => void;
}) {
  const current = networks.find((n) => n.chainId === chainId);
  const testnet = current?.testnet ?? false;
  return (
    <label
      className={`relative flex items-center gap-1.5 h-10 rounded-[12px] bg-mv-panel hover:bg-mv-raised pl-2.5 pr-2 text-xs font-bold text-mv-bone shrink-0 ${
        disabled ? "opacity-50" : "cursor-pointer"
      }`}
      title="Network"
    >
      <span className={`w-2 h-2 rounded-full shrink-0 ${testnet ? "bg-mv-accent" : "bg-mv-mint"}`} aria-hidden="true" />
      <span className="max-w-[72px] truncate">{current ? shortName(current) : `Chain ${chainId}`}</span>
      <ChevronDown size={12} strokeWidth={2.6} className="text-mv-mist" aria-hidden="true" />
      <select
        aria-label="Network"
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
        value={chainId}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
      >
        {networks.map((n) => (
          <option key={n.chainId} value={n.chainId}>
            {n.name}
          </option>
        ))}
      </select>
    </label>
  );
}
