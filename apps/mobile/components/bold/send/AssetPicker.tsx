import { useState } from "react";
import { Pressable, View } from "react-native";
import { Check, ChevronDown, ChevronUp, Plus } from "lucide-react-native";
import { colors } from "@minerva/ui-tokens";
import { Text } from "@/components/Text";
import { TokenLogo } from "@/components/bold/TokenLogo";

export interface AssetOption {
  /** "native" or the token contract address. */
  key: string;
  symbol: string;
  /** Logo key for TokenLogo: "mrv" for the native coin, else the token symbol. */
  logo: string;
  available: string;
}

interface Props {
  options: AssetOption[];
  selectedKey: string;
  chainName: string;
  onSelect: (key: string) => void;
  onAddToken: () => void;
}

/** The asset being sent, as one tappable card. Tapping opens the list of assets in place. */
export function AssetPicker({ options, selectedKey, chainName, onSelect, onAddToken }: Props) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.key === selectedKey) ?? options[0];
  return (
    <View className="bg-mv-panel rounded-lg overflow-hidden">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Choose what to send"
        onPress={() => setOpen((o) => !o)}
        className="flex-row items-center gap-3 px-3.5 py-3 active:bg-mv-raised"
      >
        <TokenLogo token={selected?.logo ?? "mrv"} chain="minerva" size={40} />
        <View className="flex-1">
          <Text variant="body-lg" weight="bold" numberOfLines={1}>
            {selected?.symbol} on {chainName}
          </Text>
          <Text variant="caption" muted style={{ fontSize: 12 }}>
            {selected?.available} available
          </Text>
        </View>
        {open ? (
          <ChevronUp size={18} color={colors.textMuted} strokeWidth={2.4} />
        ) : (
          <ChevronDown size={18} color={colors.textMuted} strokeWidth={2.4} />
        )}
      </Pressable>
      {open ? (
        <View className="px-2 pb-2 gap-1">
          {options.map((option) => {
            const active = option.key === selected?.key;
            return (
              <Pressable
                key={option.key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  onSelect(option.key);
                  setOpen(false);
                }}
                className={`flex-row items-center gap-3 rounded-md px-2.5 py-2.5 ${active ? "bg-mv-raised" : "active:bg-mv-raised"}`}
              >
                <TokenLogo token={option.logo} chain="minerva" size={34} />
                <View className="flex-1">
                  <Text variant="body" weight="bold">
                    {option.symbol}
                  </Text>
                  <Text variant="caption" muted>
                    {option.available}
                  </Text>
                </View>
                {active ? <Check size={18} color={colors.accent} strokeWidth={2.6} /> : null}
              </Pressable>
            );
          })}
          <Pressable
            accessibilityRole="button"
            onPress={onAddToken}
            className="flex-row items-center gap-3 rounded-md px-2.5 py-2.5 active:bg-mv-raised"
          >
            <View className="w-[34px] h-[34px] rounded-pill bg-mv-raised items-center justify-center">
              <Plus size={18} color={colors.accent} strokeWidth={2.6} />
            </View>
            <Text variant="body" weight="bold" style={{ color: colors.accent }}>
              Add a token
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
