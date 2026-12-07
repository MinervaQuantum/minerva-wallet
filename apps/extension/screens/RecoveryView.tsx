import { Check, Copy, Download, FileKey2, KeyRound, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { inputClass } from "../components/Field";
import { Row } from "../components/Row";
import { ViewHeader } from "../components/ViewHeader";
import { WarningCard } from "../components/WarningCard";
import type { WalletView } from "../components/walletView";
import type { ExtensionWalletState } from "../lib/useExtensionWallet";

/** Recovery Kit export, key rotation and the wallet wipe. */
export function RecoveryView({
  w,
  kitText,
  setKitText,
  copied,
  onCopy,
  onNavigate,
}: {
  w: ExtensionWalletState;
  kitText: string | null;
  setKitText: (value: string | null) => void;
  copied: boolean;
  onCopy: (text: string) => void;
  onNavigate: (view: WalletView) => void;
}) {
  const active = w.activeAccount;
  const isHashLadder = w.snapshot?.keyType === "hash-ladder";
  return (
    <div className="space-y-3">
      <ViewHeader title="Recovery" Icon={KeyRound} onBack={() => onNavigate("home")} />
      <Card className="!py-0">
        <Row label="Account" value={active?.label ?? "—"} />
        <Row label="Key version" value={active ? `v${active.keyVersion}` : "—"} />
        <Row label="Recovery Kit" detail="A passcode-encrypted backup of this account's key" last />
      </Card>
      <Button size="block" disabled={w.busy} onClick={async () => setKitText(await w.exportKit(active?.id))}>
        <FileKey2 size={16} strokeWidth={2.4} /> Export Recovery Kit
      </Button>
      {kitText ? (
        <div className="space-y-2">
          <textarea
            readOnly
            aria-label="Recovery Kit"
            className={`${inputClass} h-24 py-2.5 font-mono text-[10px] resize-none`}
            value={kitText}
          />
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={() => onCopy(kitText)}>
              {copied ? <Check size={15} /> : <Copy size={15} />} {copied ? "Copied" : "Copy kit"}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                const blob = new Blob([kitText], { type: "application/json" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                const slug = (active?.label ?? "account").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
                a.download = `minerva-recovery-kit-${slug || "account"}.json`;
                a.click();
                URL.revokeObjectURL(url);
              }}
            >
              <Download size={15} /> Download
            </Button>
          </div>
        </div>
      ) : null}
      <Button size="block" variant="secondary" disabled={w.busy} onClick={() => w.rotate()}>
        <RefreshCw size={15} className={w.busy ? "animate-spin" : ""} />
        {w.busy ? "Rotating…" : isHashLadder ? "Rotate hash-based key" : "Rotate PQ key"}
      </Button>
      <WarningCard
        severity="warning"
        title="Rotation keeps your address"
        detail={
          isHashLadder
            ? "A fresh hash-based key with 65,536 signatures replaces the current one; the 0x address stays the same. The first rotation also deploys the account. Export a new Recovery Kit afterwards: the old kit no longer controls the account."
            : "Only the ML-DSA key behind the account changes. The 0x address stays the same."
        }
      />
      <Button
        size="block"
        variant="danger"
        disabled={w.busy}
        onClick={() => {
          if (
            confirm(
              `Wipe all ${w.accounts.length} account${w.accounts.length === 1 ? "" : "s"}, tracked tokens and connected-site approvals from the browser? This cannot be undone without Recovery Kits.`,
            )
          ) {
            w.wipe();
          }
        }}
      >
        <Trash2 size={15} /> Wipe wallet
      </Button>
    </div>
  );
}
