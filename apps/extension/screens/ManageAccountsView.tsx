import { useState } from "react";
import { ChevronDown, ChevronUp, Eye, EyeOff, Import, Pencil, Plus, Trash2, Users } from "lucide-react";
import { AccountAvatar } from "../components/AccountAvatar";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { iconButtonClass, inputClass } from "../components/Field";
import { ViewHeader } from "../components/ViewHeader";
import { WarningCard } from "../components/WarningCard";
import { shorten } from "../components/format";
import type { WalletView } from "../components/walletView";
import type { ExtensionWalletState } from "../lib/useExtensionWallet";

function ManageAccounts({ w }: { w: ExtensionWalletState }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const commitRename = async (id: string) => {
    if (draft.trim()) await w.renameAccount(id, draft);
    setEditing(null);
  };

  return (
    <div className="space-y-2">
      {w.accounts.map((a, index) => (
        <div key={a.id} className={`rounded-[18px] bg-mv-panel p-2.5 ${a.hidden ? "opacity-70" : ""}`}>
          <div className="flex items-center gap-2.5">
            <AccountAvatar keyType={a.keyType} size={32} />
            <div className="min-w-0 flex-1">
              {editing === a.id ? (
                <input
                  className={`${inputClass} !h-9 !rounded-[10px] !bg-mv-raised !px-2.5`}
                  autoFocus
                  aria-label="Account name"
                  value={draft}
                  maxLength={40}
                  onChange={(e) => setDraft(e.target.value)}
                  onBlur={() => void commitRename(a.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") void commitRename(a.id);
                    if (e.key === "Escape") setEditing(null);
                  }}
                />
              ) : (
                <button
                  type="button"
                  className="flex items-center gap-1.5 max-w-full text-sm font-bold text-mv-bone hover:text-mv-accent text-left"
                  onClick={() => {
                    setDraft(a.label);
                    setEditing(a.id);
                  }}
                  title="Rename"
                >
                  <span className="truncate">{a.label}</span>
                  <Pencil size={12} className="text-mv-mist shrink-0" />
                </button>
              )}
              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-mono text-mv-mist">
                <span>{shorten(a.address)}</span>
                {a.active ? <Badge label="Active" color="positive" /> : null}
                {a.hidden ? <Badge label="Hidden" color="neutral" /> : null}
              </div>
            </div>
          </div>
          <div className="mt-1.5 flex items-center justify-end gap-0.5">
            <button
              type="button"
              className={iconButtonClass}
              title="Move up"
              aria-label={`Move ${a.label} up`}
              disabled={w.busy || index === 0}
              onClick={() => void w.moveAccount(a.id, -1)}
            >
              <ChevronUp size={16} />
            </button>
            <button
              type="button"
              className={iconButtonClass}
              title="Move down"
              aria-label={`Move ${a.label} down`}
              disabled={w.busy || index === w.accounts.length - 1}
              onClick={() => void w.moveAccount(a.id, 1)}
            >
              <ChevronDown size={16} />
            </button>
            <button
              type="button"
              className={iconButtonClass}
              title={a.hidden ? "Show" : "Hide"}
              aria-label={a.hidden ? `Show ${a.label}` : `Hide ${a.label}`}
              disabled={w.busy}
              onClick={() => void w.setAccountHidden(a.id, !a.hidden)}
            >
              {a.hidden ? <Eye size={16} /> : <EyeOff size={16} />}
            </button>
            <button
              type="button"
              className={`${iconButtonClass} hover:!text-crit`}
              title="Remove from this browser"
              aria-label={`Remove ${a.label} from this browser`}
              disabled={w.busy || w.accounts.length <= 1}
              onClick={() => {
                if (
                  confirm(
                    `Remove "${a.label}" (${shorten(a.address)}) from this browser? Without its Recovery Kit the ML-DSA key cannot be recovered.`,
                  )
                ) {
                  void w.removeAccount(a.id);
                }
              }}
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      ))}
      <WarningCard
        severity="info"
        title="One passcode for every account"
        detail="Each account has its own key and Minerva Account address, encrypted with the shared wallet passcode. Export a Recovery Kit for each account you care about."
      />
    </div>
  );
}

export function ManageAccountsView({ w, onNavigate }: { w: ExtensionWalletState; onNavigate: (view: WalletView) => void }) {
  return (
    <div className="space-y-3">
      <ViewHeader title="Manage accounts" Icon={Users} onBack={() => onNavigate("home")} />
      <ManageAccounts w={w} />
      <div className="grid grid-cols-2 gap-2">
        <Button disabled={w.busy} onClick={() => onNavigate("add-account")}>
          <Plus size={16} strokeWidth={2.6} /> Create
        </Button>
        <Button variant="secondary" disabled={w.busy} onClick={() => onNavigate("import-account")}>
          <Import size={15} /> Import kit
        </Button>
      </div>
    </div>
  );
}
