import { Pressable, View } from "react-native";
import { colors } from "@minerva/ui-tokens";
import { Text } from "@/components/Text";

interface Option<T> {
  value: T;
  label: string;
}

/** A row of chips; the selected one is gold. Used for small inline choices on settings cards. */
export function ChoiceChips<T extends string | number>({
  options,
  selected,
  onSelect,
  disableSelected,
  accessibilityLabel,
}: {
  options: Option<T>[];
  selected: T;
  onSelect: (value: T) => void;
  /** Ignore taps on the selected chip (it stays as it is). */
  disableSelected?: boolean;
  accessibilityLabel?: string;
}) {
  return (
    <View className="flex-row flex-wrap gap-2 pb-3" accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel}>
      {options.map((option) => {
        const active = option.value === selected;
        return (
          <Pressable
            key={String(option.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            disabled={active && disableSelected}
            onPress={() => onSelect(option.value)}
            className={`h-11 px-4 rounded-md items-center justify-center flex-grow ${active ? "bg-mv-accent" : "bg-mv-raised active:opacity-70"}`}
          >
            <Text variant="body" weight="bold" style={{ color: active ? colors.accentInk : colors.text }}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
