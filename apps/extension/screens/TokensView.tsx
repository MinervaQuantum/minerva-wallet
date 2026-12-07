import { Coins, Eye, EyeOff, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "../components/Button";
import { Field, iconButtonClass, inputClass } from "../components/Field";
import { TokenRow } from "../components/TokenRow";
import { ViewHeader } from "../components/ViewHeader";
import type { WalletView } from "../components/walletView";
import type { ExtensionWalletState } from "../lib/useExtensionWallet";

export function TokensView({
  w,
  tokenAddress,
  setTokenAddress,
  setNotice,
  onNavigate,
}: {
  w: ExtensionWalletState;
  tokenAddress: string;
  setTokenAddress: (value: string) => void;
  setNotice: (value: string | null) => void;
  onNavigate: (view: WalletView) => void;
}) {
  return (
    <div className="space-y-3">
      <ViewHeader title="Tokens" Icon={Coins} onBack={() => onNavigate("home")} />
      <Field label="Add a token by contract address">
        <div className="flex gap-2">
          <input
            className={`${inputClass} font-mono placeholder:font-sans`}
            value={tokenAddress}
            placeholder="0x…"
            spellCheck={false}
            onChange={(e) => setTokenAddress(e.target.value)}
          />
          <Button
            className="!px-0 w-12 shrink-0"
            aria-label="Add token"
            title="Add token"
            disabled={w.busy || !tokenAddress}
            onClick={async () => {
              await w.addToken(tokenAddress);
              setTokenAddress("");
            }}
          >
            <Plus size={18} strokeWidth={2.6} />
          </Button>
        </div>
      </Field>
      <Button
        size="block"
        variant="secondary"
        disabled={w.busy}
        onClick={async () => {
          const added = await w.discoverTokens();
          setNotice(added > 0 ? `Discovered ${added} new token${added === 1 ? "" : "s"}.` : "No new tokens found by the indexer.");
        }}
      >
        <Search size={15} /> {w.busy ? "Looking…" : "Find my tokens with the indexer"}
      </Button>
      <div className="rounded-[20px] bg-mv-panel px-2 py-1">
        {w.tokens.length === 0 ? (
          <div className="px-1 py-3 text-xs text-mv-mist">No tokens tracked on this network.</div>
        ) : null}
        {w.tokens.map((t) => (
          <div key={t.address} className={t.hidden ? "opacity-50" : ""}>
            <TokenRow
              token={t}
              ring="#1b1824"
              trailing={
                <>
                  <button
                    type="button"
                    className={iconButtonClass}
                    title={t.hidden ? "Show" : "Hide"}
                    aria-label={t.hidden ? `Show ${t.symbol}` : `Hide ${t.symbol}`}
                    disabled={w.busy}
                    onClick={() => void w.setTokenHidden(t.address, !t.hidden)}
                  >
                    {t.hidden ? <Eye size={15} /> : <EyeOff size={15} />}
                  </button>
                  <button
                    type="button"
                    className={`${iconButtonClass} hover:!text-crit`}
                    title="Remove"
                    aria-label={`Remove ${t.symbol}`}
                    disabled={w.busy}
                    onClick={() => void w.removeToken(t.address)}
                  >
                    <Trash2 size={15} />
                  </button>
                </>
              }
            />
          </div>
        ))}
      </div>
      <div className="px-1 text-xs text-mv-mist">
        Names and balances come from the Minerva RPC. The indexer lists every ERC-20 contract that has ever sent
        tokens to or from this account.
      </div>
    </div>
  );
}
