import type { ReactNode } from "react";
import { formatTokenUnits } from "@minerva/evm";
import type { TrackedTokenBalance } from "../lib/extensionTokens";
import { TokenLogo } from "./TokenLogo";
import { shorten } from "./format";

/** A token on Minerva: logo with the chain badge, name and contract, live balance. */
export function TokenRow({
  token,
  trailing,
  ring = "#0f0d16",
}: {
  token: TrackedTokenBalance;
  trailing?: ReactNode;
  ring?: string;
}) {
  return (
    <div className="flex items-center gap-3 py-2 px-1">
      <TokenLogo symbol={token.symbol} chain="minerva" size={34} ring={ring} />
      <div className="min-w-0 flex-1">
        <div className="text-[13px] font-bold text-mv-bone truncate">{token.name || token.symbol}</div>
        <div className="text-[11px] text-mv-mist truncate">
          {token.symbol} · <span className="font-mono">{shorten(token.address)}</span>
        </div>
      </div>
      <div className="text-[13px] font-bold text-mv-bone text-right shrink-0" title={token.error}>
        {token.error ? "—" : formatTokenUnits(token.balance, token.decimals)}
      </div>
      {trailing ? <div className="flex items-center shrink-0">{trailing}</div> : null}
    </div>
  );
}

/** The native coin row: MRV on the active Minerva network. */
export function NativeTokenRow({ amount, chainName, ring = "#0f0d16" }: { amount: string; chainName: string; ring?: string }) {
  return (
    <div className="flex items-center gap-3 py-2 px-1">
      <TokenLogo symbol="MRV" chain="minerva" size={34} ring={ring} />
      <div className="min-w-0 flex-1">
        <div className="text-[13px] font-bold text-mv-bone">Minerva</div>
        <div className="text-[11px] text-mv-mist truncate">MRV · native on {chainName}</div>
      </div>
      <div className="text-[13px] font-bold text-mv-bone text-right shrink-0">{amount}</div>
    </div>
  );
}
