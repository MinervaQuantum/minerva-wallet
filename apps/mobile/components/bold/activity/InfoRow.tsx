import { View } from "react-native";
import type { LucideIcon } from "lucide-react-native";
import { Text } from "@/components/Text";
import { IconTile } from "@/components/bold/IconTile";

/** A fact row inside a card: raised icon tile, muted label, bold value on the right. No hairlines. */
export function InfoRow({ Icon, label, value, middle }: { Icon: LucideIcon; label: string; value: string; middle?: boolean }) {
  return (
    <View className="flex-row items-center gap-3 py-2">
      <IconTile Icon={Icon} tone="raised" size={36} />
      <Text variant="body" muted className="flex-1">
        {label}
      </Text>
      <Text
        variant="body"
        weight="bold"
        className="text-right"
        numberOfLines={middle ? 1 : 2}
        ellipsizeMode={middle ? "middle" : "tail"}
        style={{ maxWidth: "58%" }}
      >
        {value}
      </Text>
    </View>
  );
}
