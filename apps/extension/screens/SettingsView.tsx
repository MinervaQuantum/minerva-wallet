import {
  AppWindow,
  Clock3,
  Code2,
  Coins,
  Droplet,
  ExternalLink,
  KeyRound,
  Lock,
  Repeat,
  Settings,
  ShieldCheck,
  Smartphone,
  Users,
} from "lucide-react";
import { AccountAvatar } from "../components/AccountAvatar";
import { SectionLabel } from "../components/Field";
import { ListRow } from "../components/ListRow";
import { ViewHeader } from "../components/ViewHeader";
import { openOptions } from "../components/format";
import type { WalletView } from "../components/walletView";
import type { ExtensionWalletState } from "../lib/useExtensionWallet";

/** Everything that is not on Home: security, accounts, tokens, the options pages and Lock. */
export function SettingsView({
  w,
  layout,
  onNavigate,
}: {
  w: ExtensionWalletState;
  layout: "popup" | "tab";
  onNavigate: (view: WalletView) => void;
}) {
  const snap = w.snapshot;
  const active = w.activeAccount;
  const isHashLadder = snap?.keyType === "hash-ladder";
  return (
    <div className="space-y-3">
      <ViewHeader title="Settings" Icon={Settings} onBack={() => onNavigate("home")} />

      <div className="flex items-center gap-3 rounded-[20px] bg-mv-panel p-3">
        <AccountAvatar keyType={active?.keyType} size={40} />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold text-mv-bone truncate">{active?.label ?? "Minerva Wallet"}</span>
          <span className="flex items-center gap-1 text-xs font-semibold text-mv-mint">
            <ShieldCheck size={12} strokeWidth={2.6} />
            {isHashLadder ? "Hash-based key" : "ML-DSA-65 key"}
            {active ? ` · v${active.keyVersion}` : ""}
          </span>
        </span>
        <button
          type="button"
          onClick={() => void w.lock()}
          className="inline-flex items-center gap-1.5 h-10 rounded-[12px] bg-mv-raised px-3 text-xs font-bold text-mv-accent hover:brightness-110"
        >
          <Lock size={14} strokeWidth={2.6} /> Lock
        </button>
      </div>

      <SectionLabel className="pt-1">Security</SectionLabel>
      <div className="rounded-[20px] bg-mv-panel px-3">
        <ListRow
          Icon={KeyRound}
          label="Recovery Kit and key rotation"
          value={active ? `Key v${active.keyVersion}` : undefined}
          onClick={() => onNavigate("recovery")}
        />
        <ListRow
          Icon={ShieldCheck}
          label="Security details"
          value={snap?.readinessLabel ?? "PQ Native"}
          onClick={() => onNavigate("security")}
        />
        <ListRow
          Icon={Clock3}
          label="Auto-lock"
          value={w.autoLockMinutes === 0 ? "Never" : `${w.autoLockMinutes} min`}
          onClick={() => openOptions("settings")}
          last
        />
      </div>

      <SectionLabel className="pt-1">Wallet</SectionLabel>
      <div className="rounded-[20px] bg-mv-panel px-3">
        <ListRow Icon={Users} tone="violet" label="Accounts" value={String(w.accounts.length)} onClick={() => onNavigate("accounts")} />
        <ListRow Icon={Coins} tone="violet" label="Tokens" value={String(w.tokens.length)} onClick={() => onNavigate("tokens")} />
        <ListRow Icon={AppWindow} tone="violet" label="Connected sites" onClick={() => openOptions("connected-apps")} />
        <ListRow Icon={Smartphone} tone="violet" label="Device key" onClick={() => openOptions("device-key")} />
        <ListRow Icon={Repeat} tone="violet" label="Bridge" onClick={() => onNavigate("bridge")} />
        <ListRow
          Icon={Droplet}
          tone="violet"
          label="Faucet"
          detail="Free MRV where the network has a faucet"
          disabled={w.busy}
          onClick={() => w.faucet()}
          last
        />
      </div>

      <SectionLabel className="pt-1">More</SectionLabel>
      <div className="rounded-[20px] bg-mv-panel px-3">
        <ListRow
          Icon={Code2}
          tone="mint"
          label="Developer mode"
          onClick={() => openOptions("developer-mode")}
          last={layout !== "popup"}
        />
        {layout === "popup" ? (
          <ListRow
            Icon={ExternalLink}
            tone="mint"
            label="Open in a full tab"
            onClick={() => openOptions("wallet")}
            last
          />
        ) : null}
      </div>
    </div>
  );
}
