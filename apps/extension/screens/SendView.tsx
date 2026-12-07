import { ArrowUpRight, ChevronDown, Info } from "lucide-react";
import { formatTokenUnits } from "@minerva/evm";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { Field, inputClass } from "../components/Field";
import { Row } from "../components/Row";
import { TokenLogo } from "../components/TokenLogo";
import { ViewHeader } from "../components/ViewHeader";
import { shorten } from "../components/format";
import { NATIVE_ASSET, type WalletView } from "../components/walletView";
import type { ExtensionWalletState } from "../lib/useExtensionWallet";
import type { TrackedTokenBalance } from "../lib/extensionTokens";

/** Send MRV or a tracked token. Every check lives in the wallet runtime; this view only collects input. */
export function SendView({
  w,
  visibleTokens,
  selectedToken,
  asset,
  setAsset,
  recipient,
  setRecipient,
  amount,
  setAmount,
  sendDisabled,
  onNavigate,
}: {
  w: ExtensionWalletState;
  visibleTokens: TrackedTokenBalance[];
  selectedToken: TrackedTokenBalance | null;
  asset: string;
  setAsset: (value: string) => void;
  recipient: string;
  setRecipient: (value: string) => void;
  amount: string;
  setAmount: (value: string) => void;
  sendDisabled: boolean;
  onNavigate: (view: WalletView) => void;
}) {
  const snap = w.snapshot;
  const active = w.activeAccount;
  const symbol = selectedToken?.symbol ?? "MRV";
  const available = selectedToken
    ? `${formatTokenUnits(selectedToken.balance, selectedToken.decimals)} ${selectedToken.symbol} available`
    : snap
      ? `${snap.balanceLabel} available`
      : "Native coin";

  return (
    <div className="space-y-3">
      <ViewHeader title="Send" Icon={ArrowUpRight} onBack={() => onNavigate("home")} />

      <label className="relative flex items-center gap-3 rounded-[20px] bg-mv-panel hover:bg-mv-raised px-3 py-2.5 cursor-pointer">
        <TokenLogo symbol={symbol} chain="minerva" size={38} ring="#1b1824" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold text-mv-bone truncate">
            {symbol} on {snap?.chainName ?? "Minerva"}
          </span>
          <span className="block text-xs text-mv-mist truncate">{available}</span>
        </span>
        <ChevronDown size={16} strokeWidth={2.4} className="text-mv-mist shrink-0" />
        <select
          aria-label="Asset"
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          value={asset}
          onChange={(e) => setAsset(e.target.value)}
        >
          <option value={NATIVE_ASSET}>MRV — {snap ? snap.balanceLabel : "native"}</option>
          {visibleTokens.map((t) => (
            <option key={t.address} value={t.address}>
              {t.symbol} — {formatTokenUnits(t.balance, t.decimals)} ({shorten(t.address)})
            </option>
          ))}
        </select>
      </label>

      <div className="flex flex-col items-center gap-1 py-2">
        <label htmlFor="send-amount" className="text-xs font-semibold text-mv-mist">
          Amount ({symbol})
        </label>
        <div className="flex items-baseline justify-center gap-2 w-full">
          <input
            id="send-amount"
            className="min-w-0 w-[170px] bg-transparent text-right font-display text-[40px] font-bold leading-none text-mv-bone placeholder:text-mv-raised outline-none"
            value={amount}
            inputMode="decimal"
            placeholder="0.0"
            autoComplete="off"
            onChange={(e) => setAmount(e.target.value)}
          />
          <span className="font-display text-xl font-bold text-mv-mist shrink-0">{symbol}</span>
        </div>
      </div>

      <Field label="To">
        <input
          className={`${inputClass} font-mono placeholder:font-sans`}
          value={recipient}
          placeholder="Recipient 0x address"
          spellCheck={false}
          onChange={(e) => setRecipient(e.target.value)}
        />
      </Field>

      <Card className="!py-0">
        <Row label="From" detail={active?.label} value={shorten(snap?.address)} />
        {selectedToken ? <Row label="Token contract" value={shorten(selectedToken.address)} /> : null}
        <Row label="Network" value={snap?.chainName ?? "Minerva Network"} last />
      </Card>

      <Button
        size="block"
        disabled={sendDisabled}
        onClick={async () => {
          if (selectedToken) {
            await w.sendToken({ token: selectedToken, recipient, amount });
          } else {
            await w.send({ recipient, amount });
          }
          setRecipient("");
          setAmount("");
          onNavigate("activity");
        }}
      >
        {w.busy ? "Submitting PQ transaction…" : "Sign & send"}
      </Button>
      <div className="flex gap-2 px-1 text-xs text-mv-mist">
        <Info size={14} className="shrink-0 mt-0.5" />
        <span>
          {selectedToken
            ? "An ERC-20 transfer, signed in this browser with your post-quantum key and run by your Minerva Account."
            : "Signed in this browser with your post-quantum key and sent as a Minerva PQ transaction. An undeployed account is deployed first."}
        </span>
      </div>
    </div>
  );
}
