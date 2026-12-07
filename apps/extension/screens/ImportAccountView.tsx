import { Import } from "lucide-react";
import { Button } from "../components/Button";
import { Field, inputClass } from "../components/Field";
import { ViewHeader } from "../components/ViewHeader";
import type { WalletView } from "../components/walletView";
import type { ExtensionWalletState } from "../lib/useExtensionWallet";

export function ImportAccountView({
  w,
  importKit,
  setImportKit,
  importPasscode,
  setImportPasscode,
  newLabel,
  setNewLabel,
  onNavigate,
}: {
  w: ExtensionWalletState;
  importKit: string;
  setImportKit: (value: string) => void;
  importPasscode: string;
  setImportPasscode: (value: string) => void;
  newLabel: string;
  setNewLabel: (value: string) => void;
  onNavigate: (view: WalletView) => void;
}) {
  return (
    <div className="space-y-3">
      <ViewHeader title="Import Recovery Kit" Icon={Import} onBack={() => onNavigate("accounts")} />
      <Field label="Recovery Kit JSON">
        <textarea
          className={`${inputClass} h-24 py-2.5 font-mono text-xs resize-none`}
          value={importKit}
          placeholder="Paste the exported Recovery Kit"
          onChange={(e) => setImportKit(e.target.value)}
        />
      </Field>
      <Field label="Kit passcode">
        <input
          className={inputClass}
          type="password"
          value={importPasscode}
          placeholder="Passcode the kit was exported with"
          onChange={(e) => setImportPasscode(e.target.value)}
        />
      </Field>
      <Field label="Name (optional)">
        <input
          className={inputClass}
          value={newLabel}
          maxLength={40}
          placeholder={`Account ${w.accounts.length + 1}`}
          onChange={(e) => setNewLabel(e.target.value)}
        />
      </Field>
      <Button
        size="block"
        disabled={w.busy || !importKit || importPasscode.length < 8}
        onClick={async () => {
          await w.importAccount(importKit, importPasscode, newLabel || undefined);
          setImportKit("");
          setImportPasscode("");
          setNewLabel("");
          onNavigate("home");
        }}
      >
        {w.busy ? "Importing…" : "Import as new account"}
      </Button>
      <div className="px-1 text-xs text-mv-mist">
        The kit is decrypted with its own passcode and saved again under this wallet's passcode. If the account is
        already here, the wallet just switches to it.
      </div>
    </div>
  );
}
