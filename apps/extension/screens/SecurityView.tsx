import { BadgeCheck, ShieldCheck } from "lucide-react";
import { Card } from "../components/Card";
import { SectionLabel } from "../components/Field";
import { IconTile } from "../components/IconTile";
import { Row } from "../components/Row";
import { ViewHeader } from "../components/ViewHeader";
import { WarningCard } from "../components/WarningCard";
import type { WalletView } from "../components/walletView";
import type { ExtensionWalletState } from "../lib/useExtensionWallet";

const SYSTEM_ADDRESSES = [
  { label: "ML-DSA-65 precompile", value: "0x0000000000000000000000000000000000000100" },
  { label: "SecurityModeRegistry", value: "0x0000000000000000000000000000000000000201" },
  { label: "AccountReadinessRegistry", value: "0x0000000000000000000000000000000000000202" },
  { label: "MinervaAccountFactory", value: "0x0000000000000000000000000000000000000203" },
];

export function SecurityView({ w, onNavigate }: { w: ExtensionWalletState; onNavigate: (view: WalletView) => void }) {
  const snap = w.snapshot;
  const active = w.activeAccount;
  const isHashLadder = snap?.keyType === "hash-ladder";
  return (
    <div className="space-y-3">
      <ViewHeader title="Security" Icon={ShieldCheck} onBack={() => onNavigate("home")} />
      <Card className="!py-0">
        <Row label="Security mode" value={snap?.readinessLabel ?? "PQ Native"} />
        <Row label="Key type" value={isHashLadder ? "Hash-based (MHL-1)" : "ML-DSA-65"} />
        {isHashLadder ? (
          <Row
            label="Signatures left"
            detail="On this key. Rotate before it runs out."
            value={snap?.signaturesLeft !== undefined ? `${snap.signaturesLeft.toLocaleString("en-US")} of 65,536` : "—"}
          />
        ) : null}
        <Row label="Chain ID" value={String(snap?.chainId ?? active?.chainId ?? "—")} />
        <Row label="Network" value={snap?.chainName ?? "Minerva Network"} />
        <Row label="Deployment" value={snap?.deploymentLabel ?? "Undeployed"} />
        <Row
          label="Auto-lock"
          detail="Change it under Settings"
          value={w.autoLockMinutes === 0 ? "Never" : `${w.autoLockMinutes} min`}
          last
        />
      </Card>
      <SectionLabel className="pt-1">Verified system contracts</SectionLabel>
      <div className="rounded-[20px] bg-mv-panel px-3 py-1">
        {SYSTEM_ADDRESSES.map((s, i) => (
          <div
            key={s.value}
            className={`flex items-center gap-3 py-2.5 ${i === SYSTEM_ADDRESSES.length - 1 ? "" : "border-b border-mv-line"}`}
          >
            <IconTile Icon={BadgeCheck} tone="mint" size={28} />
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold text-mv-bone">{s.label}</span>
              <span className="block text-[10px] font-mono text-mv-mist break-all">{s.value}</span>
            </span>
          </div>
        ))}
      </div>
      <WarningCard
        severity="info"
        title="Post-quantum native"
        detail={
          isHashLadder
            ? "Transactions are signed with a hash-based MHL-1 key, verified by consensus. This account does not sign messages, and a pending transaction cannot be replaced. No ECDSA fallback exists."
            : "Every signing path uses ML-DSA-65. No legacy ECDSA fallback is active on this account."
        }
      />
    </div>
  );
}
