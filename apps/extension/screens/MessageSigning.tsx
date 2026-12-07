import { useState } from "react";
import { Check, ChevronDown, ChevronUp, FileSignature, Info, ShieldAlert, ShieldCheck } from "lucide-react";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { SectionLabel } from "../components/Field";
import { IconTile } from "../components/IconTile";
import { Row } from "../components/Row";
import { WarningCard } from "../components/WarningCard";
import type { PendingRequestDetails } from "../tabs/request";

function payloadPreview(params?: unknown[]) {
  if (!params?.length) return "No payload";
  const encoded = JSON.stringify(params.length === 1 ? params[0] : params);
  return encoded.length > 180 ? `${encoded.slice(0, 180)}...` : encoded;
}

function isMinervaMethod(method?: string) {
  return method === "minerva_signMessage" || method === "minerva_signTypedData";
}

export function MessageSigning({
  origin,
  request,
  loading,
  error,
  onReject,
  onApprove,
}: {
  type?: string;
  origin?: string;
  appName?: string;
  request?: PendingRequestDetails | null;
  loading?: boolean;
  error?: string | null;
  onReject?: () => void;
  onApprove?: (passcode: string) => void;
}) {
  const [passcode, setPasscode] = useState("");
  const [showDetails, setShowDetails] = useState(false);
  const pqNative = isMinervaMethod(request?.method);
  const sessionUnlocked = Boolean(request?.sessionUnlocked);
  const host = request?.hostname ?? origin ?? "Unknown";

  return (
    <div className="min-h-screen bg-mv-black text-mv-bone font-sans flex flex-col">
      <div className="flex-1 w-full max-w-md mx-auto px-3 pt-4 pb-4 space-y-2.5">
        <header className="flex items-center gap-2.5">
          <IconTile Icon={FileSignature} tone="raised" size={38} />
          <span className="min-w-0 flex-1">
            <h1 className="font-display text-base font-bold leading-tight">Sign message</h1>
            <span className="block text-xs text-mv-mist truncate">{host}</span>
          </span>
          <Badge label={pqNative ? "PQ Native" : "Blocked"} color={pqNative ? "positive" : "warning"} />
        </header>

        {loading ? <WarningCard severity="info" title="Loading request" detail="Reading the message from the site." /> : null}
        {error ? <WarningCard severity="critical" title="Request failed" detail={error} /> : null}

        <section className="rounded-[18px] bg-mv-panel p-3 space-y-2" aria-label="What will change">
          <SectionLabel className="!px-0">What will change</SectionLabel>
          {pqNative ? (
            <div className="flex items-start gap-2.5">
              <IconTile Icon={ShieldCheck} tone="mint" size={32} />
              <span className="flex-1 text-[13px] leading-relaxed">
                Nothing leaves your account. The site gets a signed ML-DSA proof of this message.
              </span>
            </div>
          ) : (
            <div className="flex items-start gap-2.5">
              <IconTile Icon={ShieldAlert} tone="coral" size={32} />
              <span className="flex-1 text-[13px] leading-relaxed">
                Nothing. Minerva Wallet does not return fake ECDSA signatures. The site should use minerva_signMessage
                or minerva_signTypedData.
              </span>
            </div>
          )}
          <div className="rounded-[12px] bg-mv-raised p-2.5 text-[11px] font-mono text-mv-mist break-all">
            {payloadPreview(request?.params)}
          </div>
        </section>

        <div className="rounded-[18px] bg-mv-panel px-3" aria-label="Checks">
          {!pqNative ? (
            <CheckLine
              tile="bg-warn text-mv-black"
              Icon={ShieldAlert}
              title="EOA signature not supported"
              detail="This method expects a classical EOA signature. Minerva Wallet signs only PQ-native Minerva messages."
            />
          ) : (
            <CheckLine
              tile="bg-mv-mint text-mv-black"
              Icon={Check}
              title="PQ message proof"
              detail="The reply holds the address, chain ID, algorithm, public key commitment, key version, message hash and ML-DSA signature."
            />
          )}
          {request?.connected ? (
            <CheckLine tile="bg-mv-mint text-mv-black" Icon={Check} title={`This site is connected to ${request.accountLabel ?? "the active account"}`} />
          ) : (
            <CheckLine
              tile="bg-warn text-mv-black"
              Icon={ShieldAlert}
              title="This site is not connected to the active account"
              detail="Connect it first. Signing stays off until then."
            />
          )}
          <CheckLine
            tile="bg-mv-violet text-mv-black"
            Icon={Info}
            title="Hash-based accounts do not sign messages"
            detail="If the active account uses a hash-based key, the wallet refuses. Use an ML-DSA-65 account."
            last
          />
        </div>

        <button
          type="button"
          aria-expanded={showDetails}
          onClick={() => setShowDetails((v) => !v)}
          className="w-full flex items-center gap-2 rounded-[14px] bg-mv-panel/60 hover:bg-mv-panel px-3 min-h-[40px] text-xs text-mv-mist text-left"
        >
          <FileSignature size={15} className="shrink-0" />
          <span className="flex-1">ML-DSA-65 signature · no network fee</span>
          <span className="flex items-center gap-0.5 font-bold text-mv-accent">
            Details {showDetails ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </span>
        </button>

        {showDetails ? (
          <Card className="!py-0">
            <Row label="Site" value={host} />
            <Row label="Method" value={request?.method ?? "personal_sign"} />
            <Row
              label="Account"
              value={
                request?.account
                  ? `${request.accountLabel ? `${request.accountLabel} · ` : ""}${request.account.slice(0, 6)}...${request.account.slice(-4)}`
                  : "-"
              }
            />
            <Row label="Network" value={`Minerva ${request?.chainIdHex ?? ""}`.trim()} last />
          </Card>
        ) : null}

        {sessionUnlocked && pqNative ? (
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
              className="mt-2 h-12 w-full rounded-[16px] bg-mv-raised px-4 text-mv-bone outline-none focus:ring-2 focus:ring-mv-accent/60 disabled:opacity-50"
              placeholder={pqNative ? "Enter passcode" : "Not available for EOA methods"}
              disabled={!pqNative}
            />
          </Card>
        )}
      </div>

      <div className="sticky bottom-0 bg-mv-black/95 backdrop-blur">
        <div className="w-full max-w-md mx-auto px-3 pt-2 pb-3 grid grid-cols-3 gap-2">
          <Button variant="secondary" onClick={onReject}>
            Reject
          </Button>
          <Button
            className="col-span-2"
            onClick={() => onApprove?.(passcode)}
            disabled={!pqNative || !request?.connected || (!sessionUnlocked && passcode.length < 8)}
          >
            Sign message
          </Button>
        </div>
      </div>
    </div>
  );
}

function CheckLine({
  tile,
  Icon,
  title,
  detail,
  last = false,
}: {
  tile: string;
  Icon: typeof Check;
  title: string;
  detail?: string;
  last?: boolean;
}) {
  return (
    <div className={`flex items-start gap-2.5 py-2.5 ${last ? "" : "border-b border-mv-line"}`}>
      <span className={`w-[22px] h-[22px] rounded-[7px] flex items-center justify-center shrink-0 ${tile}`} aria-hidden="true">
        <Icon size={13} strokeWidth={3} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold text-mv-bone">{title}</span>
        {detail ? <span className="block text-xs text-mv-mist mt-0.5">{detail}</span> : null}
      </span>
    </div>
  );
}
