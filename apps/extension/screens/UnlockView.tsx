import { useState } from "react";
import { ArrowLeft, FileKey2, LockKeyhole, Sparkles } from "lucide-react";
import { Button } from "../components/Button";
import { Field, inputClass } from "../components/Field";
import { WarningCard } from "../components/WarningCard";
import { MINERVA_HEAD_SRC } from "../components/brand";
import { shorten } from "../components/format";
import type { ExtensionAccountSummary } from "../lib/extensionWalletVault";

/** Create, unlock or restore: the only screen a locked or empty wallet shows. */
export function UnlockView({
  mode,
  onCreate,
  onUnlock,
  onRestore,
  busy,
  accounts,
  error,
}: {
  mode: "no-wallet" | "locked";
  onCreate: (p: string) => void;
  onUnlock: (p: string) => void;
  onRestore: (encoded: string, p: string) => void;
  busy: boolean;
  accounts: ExtensionAccountSummary[];
  error: string | null;
}) {
  const [passcode, setPasscode] = useState("");
  const [confirm, setConfirm] = useState("");
  const [kit, setKit] = useState("");
  const [tab, setTab] = useState<"primary" | "restore">("primary");
  const creating = mode === "no-wallet";
  const active = accounts.find((a) => a.active);

  return (
    <div className="relative px-4 pt-6 pb-4 space-y-4 overflow-hidden">
      {/* Playful shapes behind the logo. */}
      <div aria-hidden="true" className="absolute -left-8 top-10 w-20 h-20 rounded-[26px] bg-mv-violet -rotate-[14deg]" />
      <div aria-hidden="true" className="absolute -right-6 top-2 w-16 h-16 rounded-full bg-mv-accent" />
      <div aria-hidden="true" className="absolute right-10 top-[118px] w-7 h-7 rounded-[9px] bg-mv-mint rotate-[18deg]" />
      <div aria-hidden="true" className="absolute left-12 top-[132px] w-4 h-4 rounded-full bg-mv-coral" />

      <div className="relative flex flex-col items-center gap-3 pt-2">
        <span className="w-[88px] h-[88px] rounded-[28px] bg-mv-accent flex items-center justify-center shadow-[0_0_0_6px_#0f0d16]">
          <img src={MINERVA_HEAD_SRC} alt="Minerva" className="w-[74px] h-[74px] rounded-[22px]" />
        </span>
        <div className="text-center">
          <h1 className="font-display text-2xl font-bold text-mv-bone leading-tight">
            {tab === "restore" ? "Restore a Recovery Kit" : creating ? "Create your wallet" : "Welcome back"}
          </h1>
          <p className="mt-1 text-sm text-mv-mist">
            {tab === "restore"
              ? "Paste the kit and the passcode it was saved with."
              : creating
                ? "A post-quantum Minerva Account with a normal 0x address."
                : "Unlock with your passcode. It stays in memory only."}
          </p>
          {!creating && active && tab === "primary" ? (
            <p className="mt-1 text-xs text-mv-mist">
              {accounts.length} account{accounts.length === 1 ? "" : "s"} · active: {active.label} ({shorten(active.address)})
            </p>
          ) : null}
        </div>
      </div>

      {error ? <WarningCard severity="warning" title="Could not continue" detail={error} /> : null}

      {tab === "primary" ? (
        <div className="relative space-y-3">
          <Field label={creating ? "Passcode, 8 characters or more" : "Passcode"}>
            <input
              className={inputClass}
              type="password"
              autoFocus
              value={passcode}
              placeholder="At least 8 characters"
              onChange={(e) => setPasscode(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && passcode.length >= 8 && (!creating || passcode === confirm)) {
                  creating ? onCreate(passcode) : onUnlock(passcode);
                }
              }}
            />
          </Field>
          {creating ? (
            <Field label="Confirm passcode">
              <input
                className={inputClass}
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </Field>
          ) : null}
          <Button
            size="block"
            disabled={busy || passcode.length < 8 || (creating && passcode !== confirm)}
            onClick={() => (creating ? onCreate(passcode) : onUnlock(passcode))}
          >
            {creating ? <Sparkles size={16} strokeWidth={2.4} /> : <LockKeyhole size={16} strokeWidth={2.4} />}
            {busy ? "Working…" : creating ? "Create Minerva Account" : "Unlock"}
          </Button>
          <Button variant="secondary" size="block" disabled={busy} onClick={() => setTab("restore")}>
            <FileKey2 size={16} /> Restore from Recovery Kit
          </Button>
        </div>
      ) : (
        <div className="relative space-y-3">
          <Field label="Recovery Kit JSON">
            <textarea
              className={`${inputClass} h-24 py-2.5 font-mono text-xs resize-none`}
              value={kit}
              placeholder="Paste the exported Recovery Kit"
              onChange={(e) => setKit(e.target.value)}
            />
          </Field>
          <Field label="Kit passcode">
            <input
              className={inputClass}
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
            />
          </Field>
          {!creating ? (
            <div className="text-xs text-mv-mist px-1">
              The kit is added as another account and must use the wallet passcode. For a kit with a different
              passcode, unlock first and use Add account, then Import.
            </div>
          ) : null}
          <Button
            size="block"
            disabled={busy || !kit || passcode.length < 8}
            onClick={() => onRestore(kit, passcode)}
          >
            {busy ? "Restoring…" : creating ? "Restore wallet" : "Add account from kit"}
          </Button>
          <Button variant="tertiary" size="block" disabled={busy} onClick={() => setTab("primary")}>
            <ArrowLeft size={15} /> Back
          </Button>
        </div>
      )}
    </div>
  );
}
