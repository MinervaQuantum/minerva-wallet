import { ReactNode } from "react";
import { View } from "react-native";
import type { LucideIcon } from "lucide-react-native";
import { colors } from "@minerva/ui-tokens";
import { Text } from "@/components/Text";

/** A small bold label above a group, with an optional icon. */
export function SectionLabel({ children, Icon, trailing }: { children: ReactNode; Icon?: LucideIcon; trailing?: ReactNode }) {
  return (
    <View className="flex-row items-center gap-1.5 px-1">
      {Icon ? <Icon size={14} color={colors.textMuted} strokeWidth={2.2} /> : null}
      <Text variant="caption" weight="bold" muted className="flex-1" style={{ fontSize: 12 }}>
        {children}
      </Text>
      {trailing}
    </View>
  );
}

/** A key/value line inside a panel. Value is bold; the faint divider is the only line in the panel. */
export function DetailRow({
  label,
  value,
  detail,
  Icon,
  last,
  valueColor,
  mono,
}: {
  label: string;
  value: string;
  detail?: string;
  Icon?: LucideIcon;
  last?: boolean;
  valueColor?: string;
  mono?: boolean;
}) {
  return (
    <View
      className="flex-row items-center gap-2.5 py-3"
      style={last ? undefined : { borderBottomWidth: 1, borderBottomColor: colors.line }}
    >
      {Icon ? (
        <View className="w-[30px] h-[30px] rounded-[10px] bg-mv-raised items-center justify-center">
          <Icon size={15} color={colors.text} strokeWidth={2.2} />
        </View>
      ) : null}
      <View className="flex-1 pr-2">
        <Text variant="body" muted>
          {label}
        </Text>
        {detail ? (
          <Text variant="caption" muted className="mt-0.5">
            {detail}
          </Text>
        ) : null}
      </View>
      <Text
        variant={mono ? "mono" : "body"}
        weight="bold"
        numberOfLines={2}
        className="text-right max-w-[62%]"
        style={valueColor ? { color: valueColor } : undefined}
      >
        {value}
      </Text>
    </View>
  );
}

export function shortAddress(address: string) {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}
