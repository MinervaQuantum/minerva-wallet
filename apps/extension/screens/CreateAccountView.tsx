import { Check, KeyRound, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "../components/Button";
import { Field, SectionLabel, inputClass } from "../components/Field";
import { ViewHeader } from "../components/ViewHeader";
import { WarningCard } from "../components/WarningCard";
import type { WalletView } from "../components/walletView";
import type { ExtensionWalletState } from "../lib/useExtensionWallet";

type KeyChoice = "mldsa65" | "hash-ladder";

/** New account with a key-type choice. Hash-based keys appear only where the network admits them. */
export function CreateAccountView({
  w,
  newLabel,
  setNewLabel,
  newKeyType,
  setNewKeyType,
  onNavigate,
}: {
  w: ExtensionWalletState;
  newLabel: string;
  setNewLabel: (value: string) => void;
  newKeyType: KeyChoice;
  setNewKeyType: (value: KeyChoice) => void;
  onNavigate: (view: WalletView) => void;
}) {
  const options = [
    {
      id: "mldsa65",
      title: "ML-DSA-65",
      tag: "Recommended",
      Icon: ShieldCheck,
      tile: "bg-mv-accent text-mv-accent-ink",
      detail: "Lattice-based, the NIST standard. Signs transactions and messages, supports device keys. The default.",
      enabled: true,
    },
    {
      id: "hash-ladder",
      title: "Hash-based (MHL-1)",
      tag: undefined,
      Icon: KeyRound,
      tile: "bg-mv-violet text-mv-black",
      detail: w.hashLadder.active
        ? "Security rests on keccak256 alone. Signs transactions only, 65,536 per key, then you rotate. One device per key."
        : w.hashLadder.forkBlock !== undefined
          ? `Available on this network from block ${w.hashLadder.forkBlock.toLocaleString("en-US")}.`
          : "Not available on this network yet: it needs the hash-ladder network upgrade.",
      enabled: w.hashLadder.active,
    },
  ] as const;

  return (
    <div className="space-y-3">
      <ViewHeader title="Create account" Icon={Sparkles} onBack={() => onNavigate("accounts")} />
      <div className="px-1">
        <h2 className="font-display text-xl font-bold text-mv-bone leading-tight">Choose your key</h2>
        <p className="mt-1 text-xs text-mv-mist">Both are quantum-safe. You can add the other kind later as another account.</p>
      </div>
      <SectionLabel>Key type</SectionLabel>
      <div className="grid grid-cols-1 gap-2" role="radiogroup" aria-label="Key type">
        {options.map((option) => {
          const selected = newKeyType === option.id;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={!option.enabled || w.busy}
              onClick={() => setNewKeyType(option.id)}
              className={`flex items-start gap-3 text-left rounded-[20px] bg-mv-panel border-2 p-3 transition ${
                selected ? "border-mv-accent" : "border-transparent hover:bg-mv-raised"
              } ${option.enabled ? "" : "opacity-50 cursor-not-allowed"}`}
            >
              <span className={`w-10 h-10 rounded-[13px] flex items-center justify-center shrink-0 ${option.tile}`}>
                <option.Icon size={20} strokeWidth={2.4} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-sm font-bold text-mv-bone">
                  {option.title}
                  {option.tag ? (
                    <span className="rounded-[6px] bg-mv-accent text-mv-accent-ink px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.05em]">
                      {option.tag}
                    </span>
                  ) : null}
                </span>
                <span className="block text-xs leading-relaxed text-mv-mist mt-0.5">{option.detail}</span>
              </span>
              {selected ? (
                <span className="w-5 h-5 rounded-full bg-mv-accent text-mv-accent-ink flex items-center justify-center shrink-0 mt-0.5">
                  <Check size={12} strokeWidth={3.2} />
                </span>
              ) : (
                <span className="w-5 h-5 rounded-full border-2 border-mv-raised shrink-0 mt-0.5" />
              )}
            </button>
          );
        })}
      </div>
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
        disabled={w.busy || (newKeyType === "hash-ladder" && !w.hashLadder.active)}
        onClick={async () => {
          await w.addAccount(newLabel || undefined, newKeyType);
          setNewLabel("");
          setNewKeyType("mldsa65");
          onNavigate("home");
        }}
      >
        {w.busy ? (newKeyType === "hash-ladder" ? "Generating hash-based key…" : "Generating ML-DSA key…") : "Create account"}
      </Button>
      <WarningCard
        severity="info"
        title={newKeyType === "hash-ladder" ? "A fresh hash-based key" : "A fresh post-quantum key"}
        detail={
          newKeyType === "hash-ladder"
            ? "A new MHL-1 key and Minerva Account address are generated and encrypted with your wallet passcode. Key generation takes a second or two. A pending transaction from this account cannot be replaced or cancelled: wait for it to confirm."
            : "A new ML-DSA-65 key pair and Minerva Account address are generated and encrypted with your wallet passcode. The account becomes active right away."
        }
      />
    </div>
  );
}
