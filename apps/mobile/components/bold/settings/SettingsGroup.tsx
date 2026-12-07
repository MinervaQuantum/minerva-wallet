import { Children, Fragment, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import { ChevronRight, type LucideIcon } from "lucide-react-native";
import { colors } from "@minerva/ui-tokens";
import { Text } from "@/components/Text";
import { IconTile, type TileTone } from "@/components/bold/IconTile";

/** A titled group of rows on one filled card. Rows are separated by a faint line. */
export function SettingsGroup({ title, trailing, children }: { title?: string; trailing?: ReactNode; children: ReactNode }) {
  const items = Children.toArray(children);
  return (
    <View className="gap-2">
      {title || trailing ? (
        <View className="flex-row items-center justify-between px-1.5">
          {title ? (
            <Text variant="label" muted>
              {title}
            </Text>
          ) : (
            <View />
          )}
          {trailing}
        </View>
      ) : null}
      <View className="bg-mv-panel rounded-lg px-3 py-0.5">
        {items.map((item, index) => (
          <Fragment key={index}>
            {index > 0 ? <View style={{ height: 1, backgroundColor: "rgba(246,243,255,0.06)" }} /> : null}
            {item}
          </Fragment>
        ))}
      </View>
    </View>
  );
}

interface RowProps {
  Icon: LucideIcon;
  tone?: TileTone;
  label: string;
  detail?: string;
  value?: string;
  onPress?: () => void;
  /** Extra control at the end of the row, before the chevron. */
  trailing?: ReactNode;
  /** Shows the chevron even without onPress (defaults to: chevron when the row is pressable). */
  chevron?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
}

/** One settings row: tinted icon tile, bold label, muted detail, value and chevron. */
export function GroupRow({ Icon, tone = "violet", label, detail, value, onPress, trailing, chevron, disabled, accessibilityLabel }: RowProps) {
  const showChevron = chevron ?? Boolean(onPress);
  const body = (
    <View className={`flex-row items-center gap-3 py-2.5 ${disabled ? "opacity-40" : ""}`} style={{ minHeight: 56 }}>
      <IconTile Icon={Icon} tone={tone} size={36} />
      <View className="flex-1">
        <Text variant="body-lg" weight="semibold" numberOfLines={2}>
          {label}
        </Text>
        {detail ? (
          <Text variant="caption" muted className="mt-0.5">
            {detail}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text variant="body" muted numberOfLines={1} className="text-right" style={{ maxWidth: "45%" }}>
          {value}
        </Text>
      ) : null}
      {trailing}
      {showChevron ? <ChevronRight size={18} color={colors.textMuted} strokeWidth={2.4} /> : null}
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} onPress={onPress} disabled={disabled} className="active:opacity-70">
      {body}
    </Pressable>
  );
}
