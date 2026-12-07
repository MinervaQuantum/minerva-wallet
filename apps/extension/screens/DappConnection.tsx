import { Check, Eye, Globe, PenLine, ShieldCheck, type LucideIcon } from "lucide-react";
import { AccountAvatar } from "../components/AccountAvatar";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { SectionLabel } from "../components/Field";
import { Row } from "../components/Row";
import { WarningCard } from "../components/WarningCard";
import { MINERVA_HEAD_SRC } from "../components/brand";
import type { PendingRequestDetails } from "../tabs/request";
import { useEffect, useMemo, useState } from "react";

function shortAddress(address?: string) {
  return address ? `${address.slice(0, 6)}...${address.slice(-4)}` : "No wallet";
}

const PERMISSIONS: { Icon: LucideIcon; tone: string; text: string }[] = [
  { Icon: Eye, tone: "text-mv-mint", text: "See your Minerva Account address." },
  { Icon: PenLine, tone: "text-mv-mint", text: "Ask you to approve transactions later. Each one still needs your approval." },
  { Icon: ShieldCheck, tone: "text-mv-accent", text: "It can never move funds without your OK." },
];

export function DappConnection({
  origin,
  appName,
  request,
  loading,
  error,
  onReject,
  onLimited,
  onConnect,
}: {
  origin?: string;
  appName?: string;
  request?: PendingRequestDetails | null;
  loading?: boolean;
  error?: string | null;
  verified?: boolean;
  onReject?: () => void;
  onLimited?: (passcode?: string, accountIds?: string[]) => void;
  onConnect?: (passcode?: string, accountIds?: string[]) => void;
}) {
  const [passcode, setPasscode] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const close = onReject ?? (() => window.close());
  const host = request?.hostname ?? origin ?? appName ?? "Unknown site";
  const account = request?.account;
  const accounts = useMemo(() => request?.accounts ?? [], [request?.accounts]);
  const isCreating = !account && !loading && Boolean(request);
  const multi = accounts.length > 1;

  useEffect(() => {
    if (accounts.length === 0) return;
    setSelected(accounts.filter((a) => a.active).map((a) => a.id));
  }, [accounts]);

  const canConnect = !loading && Boolean(request) && (isCreating ? passcode.length >= 8 : selected.length > 0 || !multi);
  const passcodeHelper = passcode.length >= 8
    ? "Ready to create your encrypted extension account."
    : `${Math.max(0, 8 - passcode.length)} more character${8 - passcode.length === 1 ? "" : "s"} needed.`;
  const accountValue = loading
    ? "Loading..."
    : account
      ? `${request?.accountLabel ? `${request.accountLabel} · ` : ""}${shortAddress(account)}`
      : "Will be created after approval";

  const toggle = (id: string) =>
    setSelected((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]));

  const chosen = multi ? selected : undefined;

  const connect = () => {
    if (!canConnect) return;
    onConnect?.(isCreating ? passcode : undefined, chosen);
  };

  const connectLimited = () => {
    if (!canConnect) return;
    onLimited?.(isCreating ? passcode : undefined, chosen);
  };

  return (
    <div className="min-h-screen bg-mv-black text-mv-bone font-sans flex flex-col">
      <div className="flex-1 w-full max-w-md mx-auto px-3 pt-6 pb-4 space-y-3">
        <header className="flex flex-col items-center gap-2.5 text-center">
          <div className="flex items-center gap-2.5" aria-hidden="true">
            <span className="w-[52px] h-[52px] rounded-[16px] bg-mv-panel flex items-center justify-center text-mv-bone">
              <Globe size={24} strokeWidth={2.2} />
            </span>
            <span className="flex gap-[3px]">
              <span className="w-[5px] h-[5px] rounded-full bg-mv-raised" />
              <span className="w-[5px] h-[5px] rounded-full bg-mv-accent/50" />
              <span className="w-[5px] h-[5px] rounded-full bg-mv-accent" />
            </span>
            <img src={MINERVA_HEAD_SRC} alt="" className="w-[52px] h-[52px] rounded-[16px]" />
          </div>
          <h1 className="font-display text-xl font-bold leading-tight">
            {request?.siteConnected && !request.connected ? "Connect another account?" : "Connect to this site?"}
          </h1>
          <div className="flex items-center gap-1.5 rounded-full bg-mv-panel px-3 py-1.5 text-[13px] font-bold max-w-full">
            <Globe size={13} className="text-mv-mist shrink-0" />
            <span className="truncate">{host}</span>
          </div>
          <Badge
            label={request?.connected ? "Connected" : request?.siteConnected ? "New account" : "Review"}
            color={request?.connected ? "positive" : "neutral"}
          />
          <p className="text-sm text-mv-mist px-2">
            {request?.siteConnected && !request.connected
              ? "This site is connected to another account. Approve to let it see the account selected below."
              : "Allow this site to see your Minerva Account address on the Minerva network."}
          </p>
        </header>

        {error ? <WarningCard severity="warning" title="Request needs attention" detail={error} /> : null}
        {isCreating ? (
          <WarningCard
            severity="warning"
            title="No Minerva Account found"
            detail="Enter a new passcode to create this extension's own Minerva Account, or restore a Recovery Kit from the extension popup."
          />
        ) : null}

        {multi ? (
          <div className="space-y-1.5">
            <SectionLabel>Accounts to connect</SectionLabel>
            <p className="px-1 text-xs text-mv-mist">
              The site sees only the active account. Connecting another account makes it active.
            </p>
            {accounts.map((a) => {
              const on = selected.includes(a.id);
              return (
                <label
                  key={a.id}
                  className={`flex items-center gap-3 rounded-[16px] bg-mv-panel border-2 px-2.5 py-2 cursor-pointer focus-within:ring-2 focus-within:ring-mv-bone ${
                    on ? "border-mv-accent" : "border-transparent hover:bg-mv-raised"
                  }`}
                >
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={on}
                    onChange={() => toggle(a.id)}
                  />
                  <AccountAvatar size={30} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-bold text-mv-bone truncate">{a.label}</span>
                    <span className="block text-[11px] font-mono text-mv-mist">{shortAddress(a.address)}</span>
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    {a.active ? <Badge label="Active" color="positive" /> : null}
                    {a.connected ? <Badge label="Connected" color="neutral" /> : null}
                    {on ? (
                      <span className="w-5 h-5 rounded-full bg-mv-accent text-mv-accent-ink flex items-center justify-center">
                        <Check size={12} strokeWidth={3.2} />
                      </span>
                    ) : (
                      <span className="w-5 h-5 rounded-full border-2 border-mv-raised" />
                    )}
                  </span>
                </label>
              );
            })}
          </div>
        ) : (
          <div className="space-y-1.5">
            <SectionLabel>Account</SectionLabel>
            <div className="flex items-center gap-3 rounded-[16px] bg-mv-panel border-2 border-mv-accent px-2.5 py-2">
              <AccountAvatar size={30} />
              <span className="min-w-0 flex-1 text-[13px] font-bold text-mv-bone truncate">{accountValue}</span>
            </div>
          </div>
        )}

        <div className="rounded-[16px] bg-mv-panel px-3 py-1">
          {PERMISSIONS.map((p, i) => (
            <div
              key={p.text}
              className={`flex items-center gap-2.5 py-2.5 text-[13px] ${i === PERMISSIONS.length - 1 ? "" : "border-b border-mv-line"}`}
            >
              <p.Icon size={17} strokeWidth={2.3} className={`${p.tone} shrink-0`} />
              <span className="flex-1">{p.text}</span>
            </div>
          ))}
        </div>

        <Card className="!py-0">
          <Row label="Site" value={host} />
          <Row label="Requested method" value={request?.method ?? "eth_requestAccounts"} />
          {multi ? <Row label="Active account" value={accountValue} /> : null}
          <Row label="Network" value={`Minerva ${request?.chainIdHex ?? ""}`.trim()} last />
        </Card>

        {isCreating ? (
          <Card>
            <label className="text-xs font-bold text-mv-mist" htmlFor="minerva-create-passcode">
              New wallet passcode
            </label>
            <input
              id="minerva-create-passcode"
              type="password"
              value={passcode}
              onChange={(event) => setPasscode(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") connect();
              }}
              className="mt-2 h-12 w-full rounded-[16px] bg-mv-raised px-4 text-mv-bone outline-none focus:ring-2 focus:ring-mv-accent/60"
              placeholder="At least 8 characters"
              minLength={8}
              autoFocus
            />
            <div className="mt-2 flex items-center justify-between gap-3 text-xs">
              <span className={passcode.length >= 8 ? "text-mv-mint" : "text-warn"}>{passcodeHelper}</span>
              <span className="font-mono text-mv-mist">{Math.min(passcode.length, 8)}/8</span>
            </div>
            <p className="mt-2 text-xs text-mv-mist">
              The key is encrypted in this browser extension. Plain keys are never stored.
            </p>
          </Card>
        ) : null}
      </div>

      <div className="sticky bottom-0 bg-mv-black/95 backdrop-blur">
        <div className="w-full max-w-md mx-auto px-3 pt-2 pb-3 space-y-2">
          <Button variant="tertiary" size="block" className="!h-10" onClick={connectLimited} disabled={!canConnect}>
            {isCreating ? "Create view-only" : "Connect view-only"}
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={close}>
              Reject
            </Button>
            <Button onClick={connect} disabled={!canConnect}>
              {isCreating && !canConnect ? "Enter passcode" : isCreating ? "Create and connect" : "Connect"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
