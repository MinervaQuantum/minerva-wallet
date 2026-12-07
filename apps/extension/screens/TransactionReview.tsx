import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  FileCode2,
  Info,
  KeyRound,
  PenLine,
  ShieldAlert,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { SectionLabel } from "../components/Field";
import { IconTile } from "../components/IconTile";
import { Row } from "../components/Row";
import { TokenLogo } from "../components/TokenLogo";
import { WarningCard } from "../components/WarningCard";
import type { PendingRequestDetails } from "../tabs/request";
import { buildTransactionReview, simulateWithWalletApi, type WalletApiSimulation } from "@minerva/evm";

function shortAddress(address?: string) {
  return address ? `${address.slice(0, 6)}...${address.slice(-4)}` : "-";
}

function formatMrv(valueWei?: string) {
  if (!valueWei) return "0 MRV";
  try {
    const wei = BigInt(valueWei);
    const whole = wei / 10n ** 18n;
    const fraction = wei % 10n ** 18n;
    if (fraction === 0n) return `${whole.toString()} MRV`;
    const fractionText = fraction.toString().padStart(18, "0").slice(0, 6).replace(/0+$/, "");
    return `${whole.toString()}.${fractionText || "0"} MRV`;
  } catch {
    return `${valueWei} wei`;
  }
}

function dataLabel(data?: string) {
  if (!data || data === "0x") return "None";
  return `${data.slice(0, 10)}...${data.slice(-8)}`;
}

type CheckTone = "ok" | "info" | "review" | "warning" | "critical";

const checkStyle: Record<CheckTone, { tile: string; Icon: LucideIcon }> = {
  ok: { tile: "bg-mv-mint text-mv-black", Icon: Check },
  info: { tile: "bg-mv-violet text-mv-black", Icon: Info },
  review: { tile: "bg-mv-accent text-mv-accent-ink", Icon: AlertTriangle },
  warning: { tile: "bg-warn text-mv-black", Icon: AlertTriangle },
  critical: { tile: "bg-crit text-mv-black", Icon: ShieldAlert },
};

function CheckRow({ tone, title, detail, last }: { tone: CheckTone; title: string; detail?: string; last?: boolean }) {
  const s = checkStyle[tone];
  return (
    <div className={`flex items-start gap-2.5 py-2.5 ${last ? "" : "border-b border-mv-line"}`}>
      <span className={`w-[22px] h-[22px] rounded-[7px] flex items-center justify-center shrink-0 ${s.tile}`} aria-hidden="true">
        <s.Icon size={13} strokeWidth={3} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold text-mv-bone">{title}</span>
        {detail ? <span className="block text-xs text-mv-mist mt-0.5 break-words">{detail}</span> : null}
      </span>
    </div>
  );
}

export function TransactionReview({
  origin,
  request,
  loading,
  error,
  onReject,
  onApprove,
}: {
  origin?: string;
  request?: PendingRequestDetails | null;
  loading?: boolean;
  error?: string | null;
  onReject?: () => void;
  onApprove?: (passcode: string) => void;
}) {
  const [passcode, setPasscode] = useState("");
  const [acknowledged, setAcknowledged] = useState(false);
  const tx = request?.transaction;
  const hasCalldata = Boolean(tx?.data && tx.data !== "0x");
  const sessionUnlocked = Boolean(request?.sessionUnlocked);
  // Details open by themselves when the request carries calldata, so the raw call is never hidden by default.
  const [detailsToggled, setDetailsToggled] = useState<boolean | null>(null);
  const showDetails = detailsToggled ?? hasCalldata;

  const review = useMemo(
    () =>
      buildTransactionReview({
        target: tx?.to as `0x${string}` | undefined,
        valueWei: (() => {
          try {
            return BigInt(tx?.valueWei ?? "0");
          } catch {
            return 0n;
          }
        })(),
        data: tx?.data as `0x${string}` | undefined,
        nativeSymbol: "MRV",
        requestingApp: { name: request?.hostname ?? origin ?? "Unknown site", verified: Boolean(request?.connected) },
        knownAddresses: request?.account ? [request.account as `0x${string}`] : [],
      }),
    [origin, request, tx],
  );
  const criticalWarnings = review.warnings.filter((w) => w.severity === "critical");
  // Second opinion from the Minerva wallet API (mainnet only). Advisory: it adds checks to the
  // list but never takes part in canApprove.
  const [apiSim, setApiSim] = useState<WalletApiSimulation | undefined>();
  useEffect(() => {
    setApiSim(undefined);
    if (!request?.account || !tx?.to) return;
    let active = true;
    void simulateWithWalletApi(request.chainId, { from: request.account, to: tx.to, valueWei: tx.valueWei ?? "0", data: tx.data }).then((result) => {
      if (active) setApiSim(result);
    });
    return () => {
      active = false;
    };
  }, [request?.account, request?.chainId, tx?.to, tx?.valueWei, tx?.data]);
  const canApprove = Boolean(
    tx &&
      request?.account &&
      request.connected &&
      (sessionUnlocked || passcode.length >= 8) &&
      !request.parseError &&
      (criticalWarnings.length === 0 || acknowledged),
  );
  const balanceChange =
    review.balanceChanges.length === 0
      ? "None"
      : review.balanceChanges.map((c) => `${c.deltaWei < 0n ? "-" : "+"}${formatMrv((c.deltaWei < 0n ? -c.deltaWei : c.deltaWei).toString())}`).join(", ");

  const warning = useMemo(() => {
    if (request?.parseError) return request.parseError;
    if (!request?.account) return "Create or restore a Minerva Wallet profile before approving transactions.";
    if (!request?.connected) {
      return request.siteConnected
        ? "This site is not connected to the active account. Switch accounts or connect this one first."
        : "Connect this site before approving transactions.";
    }
    if (tx?.from && tx.from.toLowerCase() !== request.account.toLowerCase()) {
      return "The requested from address does not match your active Minerva Account.";
    }
    if (hasCalldata) return "This request includes contract calldata. Only approve if you trust this site and understand the action.";
    return null;
  }, [hasCalldata, request, tx]);

  const host = request?.hostname ?? origin ?? "Unknown";
  const fromMatches = Boolean(tx?.from && request?.account && tx.from.toLowerCase() === request.account.toLowerCase());
  const checks: { tone: CheckTone; title: string; detail?: string }[] = [];
  if (request?.connected) {
    checks.push({ tone: "ok", title: `This site is connected to ${request.accountLabel ?? "this account"}` });
  }
  if (fromMatches) checks.push({ tone: "ok", title: "Sends from your active Minerva Account" });
  for (const w of review.warnings) {
    checks.push({
      tone: w.severity === "critical" ? "critical" : w.severity === "warning" ? "warning" : w.severity === "review" ? "review" : "info",
      title: w.title,
      detail: w.detail,
    });
  }
  if (apiSim && !apiSim.success) {
    checks.push({ tone: "critical", title: "The Minerva simulation says this would fail", detail: apiSim.revert ?? "It reverted against the latest block." });
  }
  for (const risk of apiSim?.risk ?? []) {
    checks.push({ tone: risk.severity === "danger" ? "critical" : risk.severity === "warning" ? "review" : "info", title: risk.title, detail: risk.detail });
  }
  if (apiSim?.success && apiSim.risk.length === 0) {
    checks.push({ tone: "ok", title: "Simulated against the latest block", detail: "The Minerva simulation found no risks." });
  }

  return (
    <div className="min-h-screen bg-mv-black text-mv-bone font-sans flex flex-col">
      <div className="flex-1 w-full max-w-md mx-auto px-3 pt-4 pb-4 space-y-2.5">
        <header className="flex items-center gap-2.5">
          <IconTile Icon={PenLine} tone="raised" size={38} />
          <span className="min-w-0 flex-1">
            <h1 className="font-display text-base font-bold leading-tight">Sign transaction</h1>
            <span className="block text-xs text-mv-mist truncate">{host}</span>
          </span>
          <Badge label={request?.connected ? "Connected" : "Not connected"} color={request?.connected ? "positive" : "warning"} />
        </header>

        {loading ? <WarningCard severity="info" title="Loading request" detail="Reading the transaction from the site." /> : null}
        {error ? <WarningCard severity="critical" title="Could not sign" detail={error} /> : null}

        <section className="rounded-[18px] bg-mv-panel p-3 space-y-2.5" aria-label="What will change">
          <SectionLabel className="!px-0">What will change</SectionLabel>
          <div className="text-sm font-bold text-mv-bone break-words">{review.action}</div>
          {review.balanceChanges.length === 0 ? (
            <div className="flex items-center gap-2.5">
              <TokenLogo symbol="MRV" chain="minerva" size={32} ring="#1b1824" />
              <span className="flex-1 text-[13px]">MRV sent with this request</span>
              <span className="text-[15px] font-bold text-mv-bone">0 MRV</span>
            </div>
          ) : (
            review.balanceChanges.map((c, i) => (
              <div key={`${c.kind}-${i}`} className="flex items-center gap-2.5">
                <TokenLogo symbol={c.kind === "value" || c.kind === "fee" ? "MRV" : c.asset} chain="minerva" size={32} ring="#1b1824" />
                <span className="flex-1 min-w-0 text-[13px]">
                  {c.kind === "fee" ? "Network fee" : c.deltaWei < 0n ? "You send on Minerva" : "You receive on Minerva"}
                </span>
                <span className={`text-[15px] font-bold text-right ${c.deltaWei < 0n ? "text-mv-coral" : "text-mv-mint"}`}>{c.label}</span>
              </div>
            ))
          )}
          {review.approval ? (
            <div className="flex items-center gap-2.5">
              <IconTile Icon={KeyRound} tone={review.approval.unlimited ? "coral" : "accent"} size={32} />
              <span className="flex-1 min-w-0 text-[13px]">
                {shortAddress(review.approval.spender)} may spend your tokens
              </span>
              <span className={`text-[13px] font-bold ${review.approval.unlimited ? "text-mv-coral" : "text-mv-bone"}`}>
                {review.approval.unlimited ? "Unlimited" : review.approval.amountWei.toString()}
              </span>
            </div>
          ) : null}
          <div className="flex items-center justify-between gap-2 text-xs text-mv-mist">
            <span>To</span>
            <span className="font-mono text-mv-bone">{shortAddress(tx?.to)}</span>
          </div>
        </section>

        {warning ? <WarningCard severity="warning" title="Review carefully" detail={warning} /> : null}

        {checks.length > 0 ? (
          <div className="rounded-[18px] bg-mv-panel px-3" aria-label="Checks">
            {checks.map((c, i) => (
              <CheckRow key={`${c.title}-${i}`} tone={c.tone} title={c.title} detail={c.detail} last={i === checks.length - 1} />
            ))}
          </div>
        ) : null}

        {criticalWarnings.length > 0 ? (
          <label className="flex items-start gap-3 rounded-[18px] bg-crit/10 px-3 py-3 text-sm text-mv-bone cursor-pointer">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 shrink-0 accent-[#ff6b6b]"
              checked={acknowledged}
              onChange={(event) => setAcknowledged(event.target.checked)}
            />
            <span>I understand the warning above and want to send this transaction anyway.</span>
          </label>
        ) : null}

        <button
          type="button"
          aria-expanded={showDetails}
          onClick={() => setDetailsToggled(!showDetails)}
          className="w-full flex items-center gap-2 rounded-[14px] bg-mv-panel/60 hover:bg-mv-panel px-3 min-h-[40px] text-xs text-mv-mist text-left"
        >
          <FileCode2 size={15} className="shrink-0" />
          <span className="flex-1">Post-quantum signature · MinervaPQTxV1 · fee paid in MRV</span>
          <span className="flex items-center gap-0.5 font-bold text-mv-accent">
            Details {showDetails ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </span>
        </button>

        {showDetails ? (
          <div className="space-y-2">
            <p className="px-1 text-xs text-mv-mist">
              Minerva Wallet signs this as a MinervaPQTxV1 smart-account call, not as an EOA transaction.
            </p>
            <Card className="!py-0">
              <Row label="Site" value={host} />
              <Row label="Method" value={request?.method ?? "eth_sendTransaction"} />
              <Row
                label="From"
                value={`${request?.accountLabel ? `${request.accountLabel} · ` : ""}${shortAddress(tx?.from ?? request?.account)}`}
              />
              <Row label="To" value={shortAddress(tx?.to)} />
              <Row label="Amount" value={formatMrv(tx?.valueWei)} />
              <Row label="Calldata" value={dataLabel(tx?.data)} />
              <Row label="Contract call" value={review.call ? `${review.call.name}: ${review.call.summary}` : "None"} />
              <Row label="Balance change" value={balanceChange} />
              <Row label="Approval" value={review.approval ? (review.approval.unlimited ? `Unlimited for ${shortAddress(review.approval.spender)}` : `${review.approval.amountWei.toString()} for ${shortAddress(review.approval.spender)}`) : "None"} />
              <Row label="Requesting app" value={review.requestingApp} />
              <Row label="Simulation" value={review.simulation.label} />
              <Row label="Network" value={`Minerva ${request?.chainIdHex ?? ""}`.trim()} last />
            </Card>
            <p className="px-1 text-xs text-mv-mist">{review.disclaimer}</p>
            {hasCalldata ? (
              <Card className="!p-3">
                <div className="text-[11px] font-mono text-mv-mist break-all">{tx?.data}</div>
              </Card>
            ) : null}
          </div>
        ) : null}

        {sessionUnlocked ? (
          <WarningCard
            severity="info"
            title="Wallet is unlocked"
            detail="The unlocked session signs this request. Lock the wallet from the popup to require the passcode again."
          />
        ) : (
          <Card className="!p-3">
            <label className="text-xs font-bold text-mv-mist" htmlFor="minerva-passcode">
              Wallet passcode
            </label>
            <input
              id="minerva-passcode"
              type="password"
              value={passcode}
              onChange={(event) => setPasscode(event.target.value)}
              className="mt-2 h-12 w-full rounded-[16px] bg-mv-raised px-4 text-mv-bone outline-none focus:ring-2 focus:ring-mv-accent/60"
              placeholder="Enter passcode"
              autoFocus
            />
          </Card>
        )}
      </div>

      <div className="sticky bottom-0 bg-mv-black/95 backdrop-blur">
        <div className="w-full max-w-md mx-auto px-3 pt-2 pb-3 grid grid-cols-3 gap-2">
          <Button variant="secondary" onClick={onReject}>
            Reject
          </Button>
          <Button className="col-span-2" onClick={() => onApprove?.(passcode)} disabled={!canApprove}>
            Sign and send
          </Button>
        </div>
      </div>
    </div>
  );
}
