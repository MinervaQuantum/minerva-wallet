import { View } from "react-native";
import type { LucideIcon } from "lucide-react-native";
import { colors } from "@minerva/ui-tokens";

export type TileTone = "accent" | "violet" | "mint" | "coral" | "raised";

const tones: Record<TileTone, { bg: string; fg: string }> = {
  accent: { bg: "rgba(242,193,78,0.14)", fg: colors.accent },
  violet: { bg: "rgba(124,108,255,0.18)", fg: colors.violetSoft },
  mint: { bg: "rgba(126,226,184,0.14)", fg: colors.mint },
  coral: { bg: "rgba(255,159,122,0.14)", fg: colors.coral },
  raised: { bg: colors.raised, fg: colors.text },
};

/** A rounded square with a tinted background and a matching icon. */
export function IconTile({ Icon, tone = "accent", size = 40 }: { Icon: LucideIcon; tone?: TileTone; size?: number }) {
  const t = tones[tone];
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.32, backgroundColor: t.bg, alignItems: "center", justifyContent: "center" }}>
      <Icon size={size * 0.5} color={t.fg} strokeWidth={2.2} />
    </View>
  );
}
