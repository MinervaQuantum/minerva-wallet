import { View } from "react-native";
import { AlertTriangle, Info, ShieldAlert } from "lucide-react-native";
import { colors } from "@minerva/ui-tokens";
import type { WarningSeverity } from "@minerva/core";
import { Text } from "./Text";

interface Props {
  severity: WarningSeverity;
  title: string;
  detail?: string;
}

/** Bold direction: a softly tinted card with a coloured icon tile, no hairline.
 *  info → violet, review/warning → gold, critical → red. */
const tint: Record<WarningSeverity, { bg: string; tile: string; icon: string }> = {
  info: { bg: "rgba(124,108,255,0.12)", tile: "rgba(124,108,255,0.22)", icon: colors.violetSoft },
  review: { bg: "rgba(242,193,78,0.10)", tile: "rgba(242,193,78,0.20)", icon: colors.accent },
  warning: { bg: "rgba(242,166,90,0.12)", tile: "rgba(242,166,90,0.22)", icon: colors.warn },
  critical: { bg: "rgba(255,107,107,0.12)", tile: "rgba(255,107,107,0.22)", icon: colors.crit },
};

export function WarningCard({ severity, title, detail }: Props) {
  const Icon = severity === "info" ? Info : severity === "critical" ? ShieldAlert : AlertTriangle;
  const t = tint[severity];
  return (
    <View className="flex-row items-start gap-3 rounded-lg p-3.5" style={{ backgroundColor: t.bg }}>
      <View className="w-9 h-9 rounded-md items-center justify-center" style={{ backgroundColor: t.tile }}>
        <Icon size={18} color={t.icon} strokeWidth={2.2} />
      </View>
      <View className="flex-1 pt-0.5">
        <Text variant="body" weight="semibold">
          {title}
        </Text>
        {detail ? (
          <Text variant="caption" muted className="mt-1">
            {detail}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
