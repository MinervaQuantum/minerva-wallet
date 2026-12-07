import { Clock } from "lucide-react";
import { ActivityList } from "../components/ActivityList";
import { ViewHeader } from "../components/ViewHeader";
import { shorten } from "../components/format";
import type { WalletView } from "../components/walletView";
import type { ExtensionWalletState } from "../lib/useExtensionWallet";

export function ActivityView({
  w,
  explorer,
  onNavigate,
}: {
  w: ExtensionWalletState;
  explorer: string | null;
  onNavigate: (view: WalletView) => void;
}) {
  const snap = w.snapshot;
  const active = w.activeAccount;
  return (
    <div className="space-y-2">
      <ViewHeader title="Activity" Icon={Clock} onBack={() => onNavigate("home")} />
      <div className="text-xs text-mv-mist px-1">
        {active?.label} · <span className="font-mono">{shorten(snap?.address ?? active?.address)}</span>
      </div>
      <ActivityList items={w.activity} explorer={explorer} />
    </div>
  );
}
