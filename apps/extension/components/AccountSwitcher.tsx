import { Check, ChevronDown, Import, Lock, Plus, Settings2, X } from "lucide-react";
import type { ExtensionWalletState } from "../lib/useExtensionWallet";
import type { ExtensionAccountSummary } from "../lib/extensionWalletVault";
import { AccountAvatar } from "./AccountAvatar";
import { Button } from "./Button";
import { iconButtonClass } from "./Field";
import { shorten } from "./format";

export type AccountNavTarget = "add-account" | "import-account" | "accounts";

/** The header button that opens the account sheet. */
export function AccountSwitcherButton({
  account,
  fallbackLabel,
  onClick,
}: {
  account: ExtensionAccountSummary | null;
  fallbackLabel: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label="Switch account"
      title={account?.address ? `Switch account (${shorten(account.address)})` : "Switch account"}
      onClick={onClick}
      className="min-w-0 flex-1 flex items-center gap-2 rounded-[12px] bg-mv-panel hover:bg-mv-raised px-2 min-h-[40px] text-left text-mv-bone"
    >
      <AccountAvatar keyType={account?.keyType} size={24} />
      <span className="min-w-0 flex-1 text-[13px] font-bold truncate">{account?.label ?? fallbackLabel}</span>
      <ChevronDown size={13} strokeWidth={2.6} className="text-mv-mist shrink-0" />
    </button>
  );
}

/** Account sheet: visible accounts, then create / import / manage, and lock. */
export function AccountSwitcher({
  w,
  onClose,
  onNavigate,
}: {
  w: ExtensionWalletState;
  onClose: () => void;
  onNavigate: (view: AccountNavTarget) => void;
}) {
  const visible = w.accounts.filter((a) => !a.hidden || a.active);
  const hiddenCount = w.accounts.length - visible.length;
  return (
    <div role="dialog" aria-label="Accounts" className="absolute inset-0 z-20 flex flex-col bg-mv-black">
      <div className="flex items-center justify-between gap-2 px-3 pt-3 pb-2">
        <span className="pl-1 font-display text-lg font-bold text-mv-bone">Accounts</span>
        <span className="flex items-center gap-1">
          <button
            type="button"
            className={iconButtonClass}
            title="Lock wallet"
            aria-label="Lock wallet"
            onClick={() => {
              onClose();
              void w.lock();
            }}
          >
            <Lock size={16} />
          </button>
          <button type="button" className={`${iconButtonClass} bg-mv-panel`} onClick={onClose} title="Close" aria-label="Close">
            <X size={16} />
          </button>
        </span>
      </div>
      <div className="flex-1 overflow-y-auto px-3 space-y-1.5">
        {visible.map((a) => (
          <button
            type="button"
            key={a.id}
            disabled={w.busy}
            onClick={async () => {
              await w.switchAccount(a.id);
              onClose();
            }}
            className={`w-full flex items-center gap-3 rounded-[16px] px-3 py-2.5 text-left disabled:opacity-50 border-2 ${
              a.active ? "border-mv-accent bg-mv-panel" : "border-transparent bg-mv-panel hover:bg-mv-raised"
            }`}
          >
            <AccountAvatar keyType={a.keyType} size={32} />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-mv-bone truncate">{a.label}</span>
              <span className="block text-[11px] text-mv-mist">
                <span className="font-mono">{shorten(a.address)}</span>
                {a.keyType === "hash-ladder" ? " · hash-based" : ""}
              </span>
            </span>
            {a.active ? (
              <span className="w-5 h-5 rounded-full bg-mv-accent text-mv-accent-ink flex items-center justify-center shrink-0">
                <Check size={12} strokeWidth={3.2} />
              </span>
            ) : null}
          </button>
        ))}
        {hiddenCount > 0 ? (
          <div className="text-xs text-mv-mist px-1 pt-1">
            {hiddenCount} hidden account{hiddenCount === 1 ? "" : "s"}. Show them under Manage.
          </div>
        ) : null}
      </div>
      <div className="px-3 pt-3 pb-3 space-y-2">
        <Button
          size="block"
          disabled={w.busy}
          onClick={() => {
            onNavigate("add-account");
            onClose();
          }}
        >
          <Plus size={16} strokeWidth={2.6} /> Create account
        </Button>
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="secondary"
            disabled={w.busy}
            className="!h-11"
            onClick={() => {
              onNavigate("import-account");
              onClose();
            }}
          >
            <Import size={15} /> Import kit
          </Button>
          <Button
            variant="secondary"
            className="!h-11"
            onClick={() => {
              onNavigate("accounts");
              onClose();
            }}
          >
            <Settings2 size={15} /> Manage
          </Button>
        </div>
      </div>
    </div>
  );
}
