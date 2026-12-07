import { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import { openOptions } from "./format";

interface StoredConnection {
  origin: string;
  hostname: string;
  accountIds?: string[];
}

type SiteState =
  | { kind: "none" }
  | { kind: "connected"; host: string }
  | { kind: "other-account"; host: string }
  | { kind: "not-connected"; host: string };

/** Reads the active tab's origin and the stored site grants. Read-only: it never changes a grant. */
function useActiveSite(activeAccountId?: string): SiteState {
  const [state, setState] = useState<SiteState>({ kind: "none" });

  useEffect(() => {
    let cancelled = false;
    const tabs = (globalThis as { chrome?: typeof chrome }).chrome?.tabs;
    if (!tabs?.query) return;
    tabs.query({ active: true, currentWindow: true }, (result) => {
      const url = result?.[0]?.url;
      if (!url) return;
      let origin: string;
      let host: string;
      try {
        const parsed = new URL(url);
        if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return;
        origin = parsed.origin;
        host = parsed.hostname;
      } catch {
        return;
      }
      chrome.runtime.sendMessage({ kind: "minerva:get-connections" }, (response) => {
        if (cancelled || chrome.runtime.lastError) return;
        const connections = (response?.ok ? response.connections : {}) as Record<string, StoredConnection>;
        const match = Object.values(connections ?? {}).find((c) => c.origin === origin);
        if (!match || (match.accountIds ?? []).length === 0) setState({ kind: "not-connected", host });
        else if (activeAccountId && (match.accountIds ?? []).includes(activeAccountId)) setState({ kind: "connected", host });
        else setState({ kind: "other-account", host });
      });
    });
    return () => {
      cancelled = true;
    };
  }, [activeAccountId]);

  return state;
}

/** Bottom bar: is the site in the current tab connected to the active account? */
export function ConnectedSiteBar({ activeAccountId, className = "" }: { activeAccountId?: string; className?: string }) {
  const site = useActiveSite(activeAccountId);
  if (site.kind === "none") return null;
  const dot = site.kind === "connected" ? "bg-mv-mint" : site.kind === "other-account" ? "bg-mv-accent" : "bg-mv-mist";
  return (
    <button
      type="button"
      onClick={() => openOptions("connected-apps")}
      title="Connected apps"
      className={`flex items-center gap-2 rounded-[12px] bg-mv-panel hover:bg-mv-raised px-3 min-h-[40px] text-xs text-left ${className}`}
    >
      <span className={`w-2 h-2 rounded-full shrink-0 ${dot}`} aria-hidden="true" />
      <span className="flex-1 min-w-0 truncate text-mv-mist">
        {site.kind === "connected" ? "Connected to " : site.kind === "other-account" ? "Another account is connected to " : "Not connected to "}
        <b className="text-mv-bone font-bold">{site.host}</b>
      </span>
      <ChevronRight size={14} strokeWidth={2.4} className="text-mv-mist shrink-0" />
    </button>
  );
}
