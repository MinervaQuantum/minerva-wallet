import type { ReactNode } from "react";
import { ChevronLeft, type LucideIcon } from "lucide-react";

/** Back button, a centred title with its icon, and an optional action on the right. */
export function ViewHeader({
  title,
  Icon,
  onBack,
  action,
}: {
  title: string;
  Icon?: LucideIcon;
  onBack: () => void;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <button
        type="button"
        aria-label="Back"
        title="Back"
        onClick={onBack}
        className="w-10 h-10 rounded-[12px] bg-mv-panel flex items-center justify-center text-mv-bone hover:bg-mv-raised shrink-0"
      >
        <ChevronLeft size={18} strokeWidth={2.4} />
      </button>
      <span className="flex items-center gap-2 font-display text-[17px] font-bold text-mv-bone min-w-0 truncate">
        {Icon ? <Icon size={17} strokeWidth={2.4} className="text-mv-accent shrink-0" /> : null}
        {title}
      </span>
      <span className="w-10 flex justify-end shrink-0">{action}</span>
    </div>
  );
}
