import { useEffect, useState, type ReactNode } from "react";
import { ChartColumn, Check, Copy, ExternalLink, Gift, HandCoins, Link2, Pencil, RotateCw, Share2, Trash2, Wallet, X, type LucideIcon } from "lucide-react";
import {
  BRIDGE_LIQUIDITY_URL,
  BRIDGE_REFER_URL,
  BRIDGE_STATS_URL,
  BRIDGE_WITHDRAWAL_DELAY_DAYS,
  MINERVA_MAINNET_CHAIN_ID,
  checkRobinhoodAddress,
  formatRewardsMrv,
  summarizeBridgePool,
  summarizeLpPosition,
} from "@minerva/evm";
import { Button } from "../components/Button";
import { Field, iconButtonClass, inputClass } from "../components/Field";
import { IconTile } from "../components/IconTile";
import { ViewHeader } from "../components/ViewHeader";
import { WarningCard } from "../components/WarningCard";
import type { WalletView } from "../components/walletView";
import { copyText } from "../lib/clipboard";
import { openExternalTab, readEarnAddress, useEarnData, writeEarnAddress } from "../lib/extensionEarn";
import type { ExtensionWalletState } from "../lib/useExtensionWallet";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[14px] bg-mv-raised p-2.5 min-w-0">
      <div className="text-[11px] font-semibold text-mv-mist">{label}</div>
      <div className="mt-0.5 text-sm font-bold text-mv-bone break-words">
        {value}
      </div>
    </div>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 border-b border-mv-line last:border-b-0">
      <span className="text-sm text-mv-mist">{label}</span>
      <span className="text-sm font-bold text-mv-bone text-right truncate max-w-[60%]">{value}</span>
    </div>
  );
}

function Section({ title, Icon, children }: { title: string; Icon: LucideIcon; children: ReactNode }) {
  return (
    <section className="rounded-[20px] bg-mv-panel p-4 space-y-3">
      <div className="flex items-center gap-2.5">
        <IconTile Icon={Icon} tone="accent" size={32} />
        <h2 className="font-display text-[15px] font-bold text-mv-bone">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function ErrorLine({ text, onRetry }: { text: string; onRetry: () => void }) {
  return (
    <div className="flex items-center gap-2 rounded-[14px] bg-warn/10 p-2.5">
      <span className="flex-1 text-xs text-mv-bone break-words">{text}</span>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1 h-8 px-2.5 rounded-[10px] bg-mv-raised text-xs font-bold text-mv-accent hover:brightness-110"
      >
        <RotateCw size={13} strokeWidth={2.4} /> Retry
      </button>
    </div>
  );
}

function TextLink({ label, url, Icon = ExternalLink }: { label: string; url: string; Icon?: LucideIcon }) {
  return (
    <button type="button" onClick={() => openExternalTab(url)} className="inline-flex items-center gap-1.5 text-xs font-bold text-mv-accent hover:underline">
      <Icon size={13} strokeWidth={2.4} /> {label}
    </button>
  );
}

function AddressEditor({
  draft,
  error,
  onChange,
  onSave,
  onCancel,
}: {
  draft: string;
  error?: string;
  onChange: (value: string) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  return (
    <form
      className="space-y-2.5"
      onSubmit={(e) => {
        e.preventDefault();
        onSave();
      }}
    >
      <div className="text-xs text-mv-mist">
        Add the Robinhood Chain address you deposit from, for example your MetaMask address. The wallet only reads it.
      </div>
      <Field label="Robinhood Chain address">
        <input
          className={`${inputClass} !bg-mv-raised font-mono placeholder:font-sans`}
          value={draft}
          placeholder="0x…"
          spellCheck={false}
          autoComplete="off"
          autoFocus
          onChange={(e) => onChange(e.target.value)}
        />
      </Field>
      {error ? <WarningCard severity="warning" title="Cannot use this address" detail={error} /> : null}
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" className="!h-10" onClick={onCancel}>
          <X size={15} strokeWidth={2.4} /> Cancel
        </Button>
        <Button type="submit" className="!h-10">
          <Check size={15} strokeWidth={2.6} /> Save
        </Button>
      </div>
    </form>
  );
}

/**
 * Earn: the bridge liquidity pool on Robinhood Chain and the referral program, read-only. The
 * wallet cannot sign on Robinhood Chain, so deposits, withdrawals and referral setup open the
 * bridge web pages in a browser tab.
 */
export function EarnView({ w, onNavigate }: { w: ExtensionWalletState; onNavigate: (view: WalletView) => void }) {
  const [address, setAddress] = useState<string | undefined>();
  const [addressLoaded, setAddressLoaded] = useState(false);
  const [editing, setEditing] = useState<"position" | "referral" | null>(null);
  const [draft, setDraft] = useState("");
  const [draftError, setDraftError] = useState<string | undefined>();
  const [copied, setCopied] = useState(false);
  const earn = useEarnData(w.chainId, address);

  useEffect(() => {
    void readEarnAddress().then((stored) => {
      setAddress(stored);
      setAddressLoaded(true);
    });
  }, []);

  const startEditing = (where: "position" | "referral") => {
    setDraft(address ?? "");
    setDraftError(undefined);
    setEditing(where);
  };

  const save = async () => {
    const check = checkRobinhoodAddress(
      draft,
      w.accounts.map((a) => a.address),
    );
    if (!check.ok) {
      setDraftError(check.message);
      return;
    }
    try {
      await writeEarnAddress(check.address);
    } catch (error) {
      setDraftError(error instanceof Error ? error.message : "The address could not be saved.");
      return;
    }
    setAddress(check.address);
    setEditing(null);
  };

  const remove = async () => {
    await writeEarnAddress(undefined).catch(() => undefined);
    setAddress(undefined);
    setEditing(null);
  };

  const link = earn.referral.data?.link;
  const copyLink = async () => {
    if (!link || !(await copyText(link))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  const shareLink = async () => {
    if (!link) return;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ url: link });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    await copyLink();
  };

  const header = (
    <ViewHeader
      title="Earn"
      Icon={HandCoins}
      onBack={() => onNavigate("home")}
      action={
        earn.enabled ? (
          <button
            type="button"
            className={`${iconButtonClass} bg-mv-panel`}
            title="Refresh"
            aria-label="Refresh"
            disabled={earn.stats.loading || earn.position.loading || earn.referral.loading}
            onClick={() => void earn.refresh()}
          >
            <RotateCw size={15} strokeWidth={2.4} />
          </button>
        ) : null
      }
    />
  );

  if (!earn.enabled) {
    return (
      <div className="space-y-3">
        {header}
        <WarningCard severity="info" title="Earning is on mainnet only" detail="Switch to Minerva mainnet to see the pool and your position." />
        <Button size="block" variant="secondary" disabled={w.busy} onClick={() => void w.switchNetwork(MINERVA_MAINNET_CHAIN_ID)}>
          Switch to mainnet
        </Button>
      </div>
    );
  }

  const pool = earn.stats.data ? summarizeBridgePool(earn.stats.data) : undefined;
  const lp = earn.position.data ? summarizeLpPosition(earn.position.data) : undefined;
  const ref = earn.referral.data;
  const poolValue = (v: string | undefined) => v ?? (earn.stats.loading ? "…" : "—");
  const posValue = (v: string | undefined) => v ?? (earn.position.loading ? "…" : "—");
  const refValue = (v: string | undefined) => v ?? (earn.referral.loading ? "…" : "—");
  const editor = (
    <AddressEditor
      draft={draft}
      error={draftError}
      onChange={(value) => {
        setDraft(value);
        setDraftError(undefined);
      }}
      onSave={() => void save()}
      onCancel={() => setEditing(null)}
    />
  );
  const addButton = (where: "position" | "referral") => (
    <Button size="block" variant="secondary" className="!h-10" onClick={() => startEditing(where)}>
      <Link2 size={15} strokeWidth={2.4} /> Add an address
    </Button>
  );

  return (
    <div className="space-y-3">
      {header}

      <div className="px-1">
        <h1 className="font-display text-xl font-bold text-mv-bone">Earn bridge fees</h1>
        <p className="mt-1 text-xs leading-relaxed text-mv-mist">
          Provide MRV liquidity to the bridge on Robinhood Chain and receive half of the bridge fees, paid weekly.
        </p>
      </div>

      <Section title="The pool" Icon={HandCoins}>
        <div className="grid grid-cols-2 gap-2">
          <Stat label="LP money in the vault" value={poolValue(pool && `${pool.lpInVault} MRV`)} />
          <Stat label="Value of one share" value={poolValue(pool && `${pool.shareValue} MRV`)} />
          <Stat label="Paid to LPs so far" value={poolValue(pool && `${pool.paidToLps} MRV`)} />
          <Stat label="Next payout" value={poolValue(pool?.nextPayout)} />
        </div>
        {pool ? (
          <div className="text-xs text-mv-mist">
            LPs get {pool.lpFeeShare} of every bridge fee. It is added to the pool each week, which raises the value of a share.
          </div>
        ) : null}
        {earn.stats.error ? <ErrorLine text={earn.stats.error} onRetry={() => void earn.refresh()} /> : null}
      </Section>

      <Section title="Your position" Icon={Wallet}>
        {editing === "position" ? (
          editor
        ) : !addressLoaded ? null : !address ? (
          <>
            <div className="text-xs text-mv-mist">
              Save the Robinhood Chain address you deposit from to see your shares and their value here.
            </div>
            {addButton("position")}
          </>
        ) : (
          <div>
            <div className="flex items-center gap-1.5">
              <span className="flex-1 min-w-0 truncate font-mono text-xs text-mv-bone" title={address}>
                {address}
              </span>
              <button type="button" className={iconButtonClass} title="Change address" aria-label="Change address" onClick={() => startEditing("position")}>
                <Pencil size={14} />
              </button>
              <button type="button" className={`${iconButtonClass} hover:!text-crit`} title="Remove address" aria-label="Remove address" onClick={() => void remove()}>
                <Trash2 size={14} />
              </button>
            </div>
            <Line label="Shares" value={posValue(lp?.shares)} />
            <Line label="Current value" value={posValue(lp && `${lp.value} MRV`)} />
            <Line label="Share of pool" value={posValue(lp?.shareOfPool)} />
            {lp && !lp.hasDeposit ? <div className="pt-1 text-xs text-mv-mist">No deposit from this address yet.</div> : null}
            {earn.position.error ? (
              <div className="pt-2">
                <ErrorLine text={earn.position.error} onRetry={() => void earn.refresh()} />
              </div>
            ) : null}
          </div>
        )}
      </Section>

      <Section title="Refer and earn" Icon={Gift}>
        {editing === "referral" ? (
          editor
        ) : address ? (
          <>
            <div className="rounded-[14px] bg-mv-raised px-3 py-2.5 font-mono text-xs text-mv-bone break-all select-all">
              {link ?? (earn.referral.loading ? "Loading your link…" : "—")}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button className="!h-10" disabled={!link} onClick={() => void copyLink()}>
                {copied ? <Check size={15} strokeWidth={2.6} /> : <Copy size={15} strokeWidth={2.4} />} {copied ? "Copied" : "Copy"}
              </Button>
              <Button variant="secondary" className="!h-10" disabled={!link} onClick={() => void shareLink()}>
                <Share2 size={15} strokeWidth={2.4} /> Share
              </Button>
            </div>
            <div>
              <Line label="Referred transfers" value={refValue(ref && String(ref.referredTransfers))} />
              <Line label="Paid to you" value={refValue(ref && `${formatRewardsMrv(ref.paidWei)} MRV`)} />
              <Line label="Owed to you" value={refValue(ref && `${formatRewardsMrv(ref.owedWei)} MRV`)} />
            </div>
            {earn.referral.error ? <ErrorLine text={earn.referral.error} onRetry={() => void earn.refresh()} /> : null}
            <div className="text-xs text-mv-mist">
              You get {pool?.referralFeeShare ?? "10%"} of the bridge fee on transfers made through your link. It is paid weekly in MRV on
              Robinhood Chain{pool?.referralMinPayout ? `, once you are owed at least ${pool.referralMinPayout} MRV` : ""}.
            </div>
          </>
        ) : (
          <>
            <div className="text-xs text-mv-mist">Your link pays to a Robinhood Chain address. Add one to get your link.</div>
            {addButton("referral")}
          </>
        )}
        <TextLink label="How referrals work" url={BRIDGE_REFER_URL} />
      </Section>

      <Button size="block" onClick={() => openExternalTab(BRIDGE_LIQUIDITY_URL)}>
        <ExternalLink size={16} strokeWidth={2.4} /> Deposit or withdraw
      </Button>
      <div className="px-1 text-xs text-mv-mist">Opens the bridge in a new tab. Connect a Robinhood Chain wallet such as MetaMask there.</div>
      <div className="flex justify-center">
        <TextLink label="Bridge stats" url={BRIDGE_STATS_URL} Icon={ChartColumn} />
      </div>

      <div className="rounded-[18px] bg-mv-panel p-3 text-xs leading-relaxed text-mv-mist">
        Earnings depend on how much people bridge. There is no fixed rate. Withdrawals unlock {BRIDGE_WITHDRAWAL_DELAY_DAYS} days after you
        request them.
      </div>
    </div>
  );
}
