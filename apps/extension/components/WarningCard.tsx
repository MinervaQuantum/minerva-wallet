import { AlertTriangle, Info, ShieldAlert } from "lucide-react";
import type { WarningSeverity } from "@minerva/core";
import { IconTile, type TileTone } from "./IconTile";

interface Props {
  severity: WarningSeverity;
  title: string;
  detail?: string;
}

const surfaceClass: Record<WarningSeverity, string> = {
  info: "bg-mv-panel",
  review: "bg-mv-accent/10",
  warning: "bg-warn/10",
  critical: "bg-crit/10",
};

const tone: Record<WarningSeverity, TileTone> = {
  info: "violet",
  review: "accent",
  warning: "warn",
  critical: "crit",
};

/** A tinted notice with an icon tile; the tint carries the severity. */
export function WarningCard({ severity, title, detail }: Props) {
  const Icon = severity === "info" ? Info : severity === "critical" ? ShieldAlert : AlertTriangle;
  return (
    <div
      role={severity === "critical" || severity === "warning" ? "alert" : undefined}
      className={`flex gap-3 rounded-[18px] p-3 ${surfaceClass[severity]}`}
    >
      <IconTile Icon={Icon} tone={tone[severity]} size={32} />
      <div className="min-w-0 flex-1 pt-0.5">
        <div className="text-sm font-bold text-mv-bone">{title}</div>
        {detail ? <div className="text-xs leading-relaxed text-mv-mist mt-0.5 break-words">{detail}</div> : null}
      </div>
    </div>
  );
}
