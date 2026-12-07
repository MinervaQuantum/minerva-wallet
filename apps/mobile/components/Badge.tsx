import { View } from "react-native";
import { badgeColorByState, colors, type BadgeColor } from "@minerva/ui-tokens";
import { Text } from "./Text";

interface Props {
  label: string;
  color?: BadgeColor;
}

/** Bold direction: tinted pill badges.
 *  positive → mint, review → gold, warning → warn orange, neutral → raised grey. */
const containerClass: Record<BadgeColor, string> = {
  positive: "bg-[rgba(126,226,184,0.16)]",
  review: "bg-[rgba(242,193,78,0.16)]",
  warning: "bg-[rgba(242,166,90,0.16)]",
  neutral: "bg-mv-raised",
};

const textClass: Record<BadgeColor, string> = {
  positive: "text-mv-mint",
  review: "text-mv-accent",
  warning: "text-warn",
  neutral: "text-mv-mist",
};

const textColor: Record<BadgeColor, string> = {
  positive: colors.mint,
  review: colors.accent,
  warning: colors.warn,
  neutral: colors.textMuted,
};

export function Badge({ label, color }: Props) {
  const resolved = color ?? badgeColorByState[label] ?? "neutral";
  return (
    <View className={`self-start px-2.5 py-1 rounded-pill ${containerClass[resolved]}`}>
      <Text variant="label" weight="medium" className={textClass[resolved]} style={{ color: textColor[resolved] }}>
        {label}
      </Text>
    </View>
  );
}
