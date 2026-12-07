import { Pressable, TextInput, View } from "react-native";
import { colors } from "@minerva/ui-tokens";
import { Text } from "@/components/Text";

interface Props {
  value: string;
  onChangeText: (value: string) => void;
  symbol: string;
  /** A short line under the number, e.g. "≈ $12.40". */
  hint?: string;
  /** Turns the number coral when the amount cannot be sent. */
  problem?: boolean;
  onPercent: (percent: number) => void;
  onMax: () => void;
  disabled?: boolean;
}

const PERCENTS = [10, 25, 50] as const;

/** The big amount in display type, with quick 10 / 25 / 50 % and Max chips. */
export function AmountEntry({ value, onChangeText, symbol, hint, problem, onPercent, onMax, disabled }: Props) {
  // Shrink the number as it grows so it stays on one line in its half of the row.
  const length = Math.max(value.length, 1);
  const fontSize = Math.max(22, Math.min(52, Math.floor(165 / (0.62 * length))));
  const symbolSize = Math.max(18, Math.round(fontSize * 0.5));
  return (
    <View className="gap-3">
      <View className="items-center pt-5 pb-1 gap-1.5">
        <Text variant="caption" weight="bold" muted style={{ fontSize: 12 }}>
          Amount
        </Text>
        <View className="flex-row items-center w-full">
          <TextInput
            accessibilityLabel={`Amount in ${symbol}`}
            value={value}
            onChangeText={onChangeText}
            placeholder="0"
            placeholderTextColor={colors.textMuted}
            keyboardType="decimal-pad"
            className="flex-1 font-display"
            style={{
              color: problem ? colors.coral : colors.text,
              fontSize,
              lineHeight: Math.round(fontSize * 1.2),
              fontWeight: "700",
              textAlign: "right",
              paddingVertical: 0,
              letterSpacing: -1,
            }}
          />
          <View className="flex-1 pl-2">
            <Text
              numberOfLines={1}
              className="font-display"
              style={{ color: colors.textMuted, fontSize: symbolSize, fontWeight: "700" }}
            >
              {symbol}
            </Text>
          </View>
        </View>
        {hint ? (
          <Text variant="body" muted>
            {hint}
          </Text>
        ) : null}
      </View>
      <View className={`flex-row gap-1.5 ${disabled ? "opacity-40" : ""}`}>
        {PERCENTS.map((percent) => (
          <Pressable
            key={percent}
            accessibilityRole="button"
            accessibilityLabel={`${percent} percent of balance`}
            disabled={disabled}
            onPress={() => onPercent(percent)}
            className="flex-1 h-11 rounded-md bg-mv-panel items-center justify-center active:bg-mv-raised"
          >
            <Text variant="body" weight="bold">
              {percent}%
            </Text>
          </Pressable>
        ))}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Send the maximum"
          disabled={disabled}
          onPress={onMax}
          className="flex-1 h-11 rounded-md bg-mv-raised items-center justify-center active:bg-mv-panel"
        >
          <Text variant="body" weight="bold" style={{ color: colors.accent }}>
            Max
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
