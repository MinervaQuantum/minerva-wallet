import type { ReactNode } from "react";
import { ChevronRight, type LucideIcon } from "lucide-react";
import { IconTile, type TileTone } from "./IconTile";

/** A tappable settings-style row: icon tile, label, value, chevron. */
export function ListRow({
  Icon,
  tone = "accent",
  label,
  detail,
  value,
  onClick,
  disabled,
  last = false,
  trailing,
}: {
  Icon: LucideIcon;
  tone?: TileTone;
  label: string;
  detail?: string;
  value?: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  last?: boolean;
  trailing?: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`w-full flex items-center gap-3 py-2 min-h-[52px] text-left text-mv-bone disabled:opacity-40 ${
        last ? "" : "border-b border-mv-line"
      }`}
    >
      <IconTile Icon={Icon} tone={tone} size={32} />
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-semibold truncate">{label}</span>
        {detail ? <span className="block text-xs text-mv-mist truncate">{detail}</span> : null}
      </span>
      {value !== undefined ? <span className="text-xs text-mv-mist shrink-0 max-w-[40%] truncate">{value}</span> : null}
      {trailing ?? <ChevronRight size={15} strokeWidth={2.4} className="text-mv-mist shrink-0" />}
    </button>
  );
}
