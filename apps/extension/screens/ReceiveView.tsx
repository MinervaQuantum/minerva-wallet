import { ArrowDownLeft, Check, Copy, Droplet, Info } from "lucide-react";
import { Button } from "../components/Button";
import { QrCode } from "../components/QrCode";
import { ViewHeader } from "../components/ViewHeader";
import type { WalletView } from "../components/walletView";
import type { ExtensionWalletState } from "../lib/useExtensionWallet";
import { MINERVA_MAINNET_CHAIN_ID } from "@minerva/evm";

/** The first and last four hex digits in gold, so the address is easy to check by eye. */
function HighlightedAddress({ address }: { address: string }) {
  if (address.length < 12) return <>{address}</>;
  return (
    <>
      {address.slice(0, 2)}
      <b className="text-mv-accent font-bold">{address.slice(2, 6)}</b>
      {address.slice(6, -4)}
      <b className="text-mv-accent font-bold">{address.slice(-4)}</b>
    </>
  );
}

export function ReceiveView({
  w,
  copied,
  onCopy,
  onNavigate,
}: {
  w: ExtensionWalletState;
  copied: boolean;
  onCopy: (text: string) => void;
  onNavigate: (view: WalletView) => void;
}) {
  const snap = w.snapshot;
  const active = w.activeAccount;
  const address = snap?.address ?? active?.address;
  const copyAddress = () => (snap?.address ?? active?.address) && onCopy(snap?.address ?? active?.address ?? "");

  return (
    <div className="space-y-3">
      <ViewHeader title="Receive" Icon={ArrowDownLeft} onBack={() => onNavigate("home")} />
      <div className="flex flex-col items-center gap-2">
        <QrCode value={snap?.address ?? active?.address ?? ""} size={176} />
        <span className="text-sm font-bold text-mv-bone">{active?.label}</span>
      </div>
      <button
        type="button"
        onClick={copyAddress}
        title="Copy address"
        className="w-full text-left rounded-[18px] bg-mv-panel hover:bg-mv-raised px-4 py-3"
      >
        <span className="block text-xs font-semibold text-mv-mist">
          Your address on {snap?.chainName ?? "Minerva Network"}
        </span>
        <span className="mt-1 block font-mono text-[13px] leading-relaxed text-mv-bone break-all">
          {address ? <HighlightedAddress address={address} /> : "—"}
        </span>
      </button>
      <div className="grid grid-cols-2 gap-2">
        <Button onClick={copyAddress}>
          {copied ? <Check size={16} strokeWidth={2.6} /> : <Copy size={16} strokeWidth={2.4} />}
          {copied ? "Copied" : "Copy"}
        </Button>
        {w.chainId !== MINERVA_MAINNET_CHAIN_ID ? (
          <Button variant="secondary" disabled={w.busy} onClick={() => w.faucet()}>
            <Droplet size={16} /> Faucet MRV
          </Button>
        ) : null}
      </div>
      <div className="flex gap-2.5 rounded-[18px] bg-mv-accent/10 p-3 text-xs leading-relaxed text-mv-bone">
        <Info size={16} className="text-mv-accent shrink-0 mt-0.5" />
        <span>
          This is your Minerva Account: a normal 0x address on <b>Minerva</b>, controlled by your post-quantum
          key. Only send MRV and Minerva tokens here.
        </span>
      </div>
    </div>
  );
}
