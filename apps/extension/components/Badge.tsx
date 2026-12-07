import { badgeColorByState, type BadgeColor } from "@minerva/ui-tokens";

interface Props {
  label: string;
  color?: BadgeColor;
}

const containerClass: Record<BadgeColor, string> = {
  positive: "bg-mv-mint/15 text-mv-mint",
  review: "bg-mv-accent/15 text-mv-accent",
  warning: "bg-warn/15 text-warn",
  neutral: "bg-mv-raised text-mv-mist",
};

/** A small tinted pill for states. */
export function Badge({ label, color }: Props) {
  const resolved = color ?? badgeColorByState[label] ?? "neutral";
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap px-2 py-1 rounded-[8px] text-[10px] font-extrabold uppercase tracking-[0.06em] ${containerClass[resolved]}`}
    >
      {label}
    </span>
  );
}
