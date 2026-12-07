import { Pressable, View } from "react-native";
import type { LucideIcon } from "lucide-react-native";
import { colors } from "@minerva/ui-tokens";
import { Text } from "@/components/Text";

type Variant = "primary" | "secondary" | "tertiary";

const container: Record<Variant, string> = {
  primary: "bg-mv-accent active:bg-[#d9a93a]",
  secondary: "bg-mv-panel active:bg-mv-raised",
  tertiary: "bg-transparent active:bg-mv-panel",
};

const ink: Record<Variant, string> = {
  primary: colors.accentInk,
  secondary: colors.text,
  tertiary: colors.textMuted,
};

/** A full-width button with an optional leading icon (gold primary, card-colour secondary). */
export function ActionButton({
  label,
  Icon,
  onPress,
  variant = "primary",
  disabled,
  flex,
}: {
  label: string;
  Icon?: LucideIcon;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  /** Share a row with another button instead of taking the full width. */
  flex?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={onPress}
      className={`${flex ? "flex-1" : "w-full"} ${variant === "primary" ? "h-14" : "h-[52px]"} rounded-lg px-5 flex-row items-center justify-center gap-2.5 ${container[variant]} ${disabled ? "opacity-40" : ""}`}
    >
      {Icon ? <Icon size={20} color={ink[variant]} strokeWidth={2.5} /> : null}
      <View>
        <Text variant="body-lg" weight="bold" numberOfLines={1} style={{ color: ink[variant] }}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}
