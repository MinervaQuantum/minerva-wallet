import type { LucideIcon } from "lucide-react";

export type TileTone = "accent" | "violet" | "mint" | "coral" | "raised" | "crit" | "warn" | "solid-accent" | "solid-violet" | "solid-mint";

const tones: Record<TileTone, string> = {
  accent: "bg-mv-accent/15 text-mv-accent",
  violet: "bg-mv-violet/20 text-mv-violet-soft",
  mint: "bg-mv-mint/15 text-mv-mint",
  coral: "bg-mv-coral/15 text-mv-coral",
  raised: "bg-mv-raised text-mv-bone",
  crit: "bg-crit/15 text-crit",
  warn: "bg-warn/15 text-warn",
  "solid-accent": "bg-mv-accent text-mv-accent-ink",
  "solid-violet": "bg-mv-violet text-mv-black",
  "solid-mint": "bg-mv-mint text-mv-black",
};

/** A rounded square with a tinted background and a matching icon. */
export function IconTile({ Icon, tone = "accent", size = 36 }: { Icon: LucideIcon; tone?: TileTone; size?: number }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center shrink-0 ${tones[tone]}`}
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.32) }}
    >
      <Icon size={Math.round(size * 0.5)} strokeWidth={2.3} />
    </span>
  );
}
