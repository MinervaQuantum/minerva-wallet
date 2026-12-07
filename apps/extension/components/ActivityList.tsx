import { ArrowDownLeft, ArrowUpRight, ExternalLink, ShieldCheck, type LucideIcon } from "lucide-react";
import type { ExtensionActivityItem } from "../lib/extensionWalletVault";
import { Badge } from "./Badge";
import { IconTile, type TileTone } from "./IconTile";

const kind: Record<ExtensionActivityItem["type"], { Icon: LucideIcon; tone: TileTone }> = {
  send: { Icon: ArrowUpRight, tone: "coral" },
  receive: { Icon: ArrowDownLeft, tone: "mint" },
  security: { Icon: ShieldCheck, tone: "violet" },
};

function when(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const sameDay = d.toDateString() === new Date().toDateString();
  return sameDay
    ? d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

/** Activity entries with a tile per kind, the status and an explorer link when there is a hash. */
export function ActivityList({ items, explorer }: { items: ExtensionActivityItem[]; explorer: string | null }) {
  if (items.length === 0) {
    return <div className="text-sm text-mv-mist py-6 text-center">No activity yet.</div>;
  }
  return (
    <div className="flex flex-col">
      {items.map((a) => {
        const k = kind[a.type] ?? kind.security;
        return (
          <div key={a.id} className="flex items-start gap-3 py-2 px-1">
            <IconTile Icon={k.Icon} tone={k.tone} size={36} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-bold text-mv-bone truncate">{a.title}</span>
                <Badge
                  label={a.status}
                  color={a.status === "success" ? "positive" : a.status === "failed" ? "warning" : "neutral"}
                />
              </div>
              <div className="text-[11px] text-mv-mist mt-0.5 break-words">
                {a.detail}
                {when(a.occurredAt) ? ` · ${when(a.occurredAt)}` : ""}
              </div>
              {a.hash && explorer ? (
                <a
                  className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-mv-accent hover:text-mv-bone"
                  href={`${explorer}/tx/${a.hash}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  View on explorer <ExternalLink size={11} />
                </a>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
