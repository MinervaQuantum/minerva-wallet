import { Pressable, View } from "react-native";
import { ChevronRight, type LucideIcon } from "lucide-react-native";
import { Text } from "./Text";
import { colors } from "@minerva/ui-tokens";

type IconColor = "green" | "orange" | "gray" | "yellow";

interface Props {
  Icon: LucideIcon;
  /** Retained for source-compat with Phase 1–3 callers; ignored visually in Phase 4. */
  iconColor?: IconColor;
  label: string;
  detail?: string;
  onPress?: () => void;
  /** Use a stronger hairline emphasis for rare priority rows. */
  accent?: boolean;
}

/** Bold direction: a tinted icon tile (iconColor picks the tint), bold label, muted detail. */
const tileTint: Record<IconColor, { bg: string; fg: string }> = {
  green: { bg: "rgba(126,226,184,0.14)", fg: colors.mint },
  orange: { bg: "rgba(255,159,122,0.14)", fg: colors.coral },
  yellow: { bg: "rgba(242,193,78,0.14)", fg: colors.accent },
  gray: { bg: "rgba(124,108,255,0.18)", fg: colors.violetSoft },
};
export function SettingsRow({ Icon, iconColor, label, detail, onPress, accent = false }: Props) {
  const tint = tileTint[iconColor ?? (accent ? "yellow" : "gray")];
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center gap-3 py-3 border-b border-mv-line"
    >
      <View className="w-10 h-10 rounded-md items-center justify-center" style={{ backgroundColor: tint.bg }}>
        <Icon size={20} color={tint.fg} strokeWidth={2.2} />
      </View>
      <View className="flex-1">
        <Text variant="body-lg" weight="semibold">
          {label}
        </Text>
        {detail ? (
          <Text variant="caption" muted className="mt-0.5">
            {detail}
          </Text>
        ) : null}
      </View>
      <ChevronRight size={20} color={colors.textMuted} />
    </Pressable>
  );
}
