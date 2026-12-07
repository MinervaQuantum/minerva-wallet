import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, ChevronRight, Coins, HandCoins, Repeat, ShieldCheck } from "lucide-react";
import { ActivityList } from "../components/ActivityList";
import { BalanceCard } from "../components/BalanceCard";
import { IconTile } from "../components/IconTile";
import { NativeTokenRow, TokenRow } from "../components/TokenRow";
import { WarningCard } from "../components/WarningCard";
import type { ExtensionWalletState } from "../lib/useExtensionWallet";
import type { TrackedTokenBalance } from "../lib/extensionTokens";
import type { WalletView } from "../components/walletView";
import { MINERVA_MAINNET_CHAIN_ID } from "@minerva/evm";

/** Home: the gold balance card, then tokens or recent activity. Live data only. */
export function HomeView({
  w,
  visibleTokens,
  explorer,
  copied,
  onCopy,
  onNavigate,
}: {
  w: ExtensionWalletState;
  visibleTokens: TrackedTokenBalance[];
  explorer: string | null;
  copied: boolean;
  onCopy: (text: string) => void;
  onNavigate: (view: WalletView) => void;
}) {
  const [tab, setTab] = useState<"tokens" | "activity">("tokens");
  const snap = w.snapshot;
  const active = w.activeAccount;
  const isHashLadder = snap?.keyType === "hash-ladder";

  return (
    <div className="space-y-3">
      <BalanceCard
        snapshot={snap}
        address={snap?.address ?? active?.address}
        isHashLadder={isHashLadder}
        busy={w.busy}
        copied={copied}
        onCopy={() => snap && onCopy(snap.address)}
        onRefresh={() => w.refresh()}
        actions={[
          { label: "Send", Icon: ArrowUpRight, onClick: () => onNavigate("send"), strong: true },
          { label: "Receive", Icon: ArrowDownLeft, onClick: () => onNavigate("receive") },
          { label: "Bridge", Icon: Repeat, onClick: () => onNavigate("bridge") },
          { label: "Earn", Icon: HandCoins, onClick: () => onNavigate("earn") },
          { label: "Secure", Icon: ShieldCheck, onClick: () => onNavigate("security") },
        ]}
      />

      {snap && !snap.deployed ? (
        <WarningCard
          severity="info"
          title="Account not deployed yet"
          detail={
            w.chainId === MINERVA_MAINNET_CHAIN_ID
              ? "The 0x address is reserved. Receive MRV at it, or bridge it in from Robinhood Chain; your first send then deploys the account."
              : "The 0x address is reserved. Fund it with MRV (the testnet has a faucet), then a send will deploy it."
          }
        />
      ) : null}

      <div role="tablist" aria-label="Home" className="grid grid-cols-2 gap-1 rounded-[14px] bg-mv-panel p-1">
        {(["tokens", "activity"] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`h-9 rounded-[10px] text-xs font-bold ${
              tab === t ? "bg-mv-raised text-mv-bone" : "text-mv-mist hover:text-mv-bone"
            }`}
          >
            {t === "tokens" ? "Tokens" : "Activity"}
          </button>
        ))}
      </div>

      {tab === "tokens" ? (
        <div className="flex flex-col">
          <NativeTokenRow
            amount={snap ? snap.balanceLabel.replace(/ MRV$/, "") : "—"}
            chainName={snap?.chainName ?? "Minerva Network"}
          />
          {visibleTokens.map((t) => (
            <TokenRow key={t.address} token={t} />
          ))}
          {visibleTokens.length === 0 ? (
            <div className="px-1 py-2 text-xs text-mv-mist">
              No tokens tracked yet. Add one by address or find them with the indexer.
            </div>
          ) : null}
          <button
            type="button"
            onClick={() => onNavigate("tokens")}
            className="mt-1 flex items-center gap-3 rounded-[14px] bg-mv-panel hover:bg-mv-raised px-3 min-h-[44px] text-left"
          >
            <IconTile Icon={Coins} tone="accent" size={28} />
            <span className="flex-1 text-[13px] font-bold text-mv-bone">Manage tokens</span>
            <ChevronRight size={15} strokeWidth={2.4} className="text-mv-mist" />
          </button>
        </div>
      ) : (
        <div>
          <ActivityList items={w.activity} explorer={explorer} />
          {w.activity.length > 0 ? (
            <button
              type="button"
              onClick={() => onNavigate("activity")}
              className="mt-1 w-full flex items-center justify-center gap-1 min-h-[40px] rounded-[14px] bg-mv-panel hover:bg-mv-raised text-xs font-bold text-mv-accent"
            >
              Open activity <ChevronRight size={14} strokeWidth={2.4} />
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}
