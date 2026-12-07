import { Pressable, View } from "react-native";
import type { LucideIcon } from "lucide-react-native";
import { colors } from "@minerva/ui-tokens";
import { Text } from "@/components/Text";
import { IconTile } from "@/components/bold/IconTile";
import { activityAmount, activityIcon, activitySubline, activityTone, type AnyActivity } from "./activityStyle";

/** A filter chip with an icon. Selected: bone fill with dark text. */
export function FilterChip({ Icon, label, selected, onPress }: { Icon: LucideIcon; label: string; selected: boolean; onPress: () => void }) {
  const fg = selected ? colors.background : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      className={`flex-row items-center gap-1.5 h-11 px-3.5 rounded-pill ${selected ? "bg-mv-bone" : "bg-mv-panel active:bg-mv-raised"}`}
    >
      <Icon size={15} color={fg} strokeWidth={2.4} />
      <Text variant="caption" weight="bold" style={{ color: fg }}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Small uppercase day heading: TODAY, YESTERDAY, then dates. */
export function DayHeading({ label }: { label: string }) {
  return (
    <Text variant="caption" weight="bold" muted className="px-1 pt-2" style={{ letterSpacing: 1.2 }}>
      {label}
    </Text>
  );
}

/** One activity entry: coloured tile by type, title, counterparty and time, signed amount. */
export function ActivityRow({ item, onPress }: { item: AnyActivity; onPress: () => void }) {
  const amount = activityAmount(item);
  return (
    <Pressable onPress={onPress} className="flex-row items-center gap-3 px-1 py-2 rounded-lg active:bg-mv-panel">
      <IconTile Icon={activityIcon[item.type]} tone={activityTone[item.type]} size={42} />
      <View className="flex-1">
        <Text variant="body-lg" weight="semibold" numberOfLines={1}>
          {item.title}
        </Text>
        <Text variant="caption" muted numberOfLines={1} style={item.status === "failed" ? { color: colors.coral } : undefined}>
          {activitySubline(item)}
        </Text>
      </View>
      {amount ? (
        <Text variant="body-lg" weight="bold" numberOfLines={1} style={{ color: amount.color, maxWidth: "42%" }}>
          {amount.text}
        </Text>
      ) : null}
    </Pressable>
  );
}

/** A pending entry, pinned above the list in a highlighted card. The feed carries no block
 *  progress, so the bar runs as an open "waiting" track rather than a fake percentage. */
export function PendingActivityCard({ item, onPress }: { item: AnyActivity; onPress: () => void }) {
  const Icon = activityIcon[item.type];
  return (
    <Pressable onPress={onPress} className="bg-mv-panel rounded-lg p-3.5 gap-2.5 active:bg-mv-raised">
      <View className="flex-row items-center gap-3">
        <View className="w-11 h-11 rounded-md items-center justify-center" style={{ backgroundColor: colors.accent }}>
          <Icon size={22} color={colors.accentInk} strokeWidth={2.4} />
        </View>
        <View className="flex-1">
          <Text variant="body-lg" weight="bold" numberOfLines={1}>
            {item.title}
          </Text>
          <Text variant="caption" muted numberOfLines={1}>
            Waiting for confirmation · {item.timestamp}
          </Text>
        </View>
        {item.amountLabel ? (
          <Text variant="body-lg" weight="bold" numberOfLines={1}>
            {item.amountLabel}
          </Text>
        ) : null}
      </View>
      <View className="h-2 rounded-pill bg-mv-raised overflow-hidden">
        <View className="h-2 rounded-pill w-1/3" style={{ backgroundColor: colors.accent }} />
      </View>
    </Pressable>
  );
}
