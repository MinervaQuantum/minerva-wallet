import { ActivityIndicator, Pressable, View } from "react-native";
import { Check, KeyRound, Star, type LucideIcon } from "lucide-react-native";
import { colors } from "@minerva/ui-tokens";
import { Text } from "@/components/Text";
import type { MinervaKeyType } from "@/lib/pqDevWallet";
import { hashLadderOptionDetail, type HashLadderAvailability } from "@/lib/hashLadder";

interface Props {
  value: MinervaKeyType;
  onChange: (value: MinervaKeyType) => void;
  availability: HashLadderAvailability;
  disabled?: boolean;
  /** Draw the small "Key type" label above the cards (default true). Screens with their own heading turn it off. */
  showLabel?: boolean;
}

interface Option {
  id: MinervaKeyType;
  title: string;
  detail: string;
  enabled: boolean;
  recommended?: boolean;
  Icon: LucideIcon;
  tile: string;
}

/** Key type choice for a new account, worded as in the browser extension. ML-DSA-65 is the default.
 *  Two big selectable cards: violet star for ML-DSA, mint key for hash-based, gold outline when chosen. */
export function KeyTypePicker({ value, onChange, availability, disabled, showLabel = true }: Props) {
  const options: Option[] = [
    {
      id: "mldsa65",
      title: "ML-DSA-65",
      detail: "Lattice-based NIST standard. Signs transactions and messages, supports device keys.",
      enabled: true,
      recommended: true,
      Icon: Star,
      tile: colors.violet,
    },
    {
      id: "hash-ladder",
      title: "Hash-based (MHL-1)",
      detail: hashLadderOptionDetail(availability),
      enabled: availability.active,
      Icon: KeyRound,
      tile: colors.mint,
    },
  ];

  return (
    <View className="gap-2.5" accessibilityRole="radiogroup" accessibilityLabel="Key type">
      {showLabel ? (
        <Text variant="label" muted className="px-1">
          Key type
        </Text>
      ) : null}
      {options.map((option) => {
        const selected = value === option.id;
        const usable = option.enabled && !disabled;
        const checking = option.id === "hash-ladder" && availability.checking;
        return (
          <Pressable
            key={option.id}
            accessibilityRole="radio"
            accessibilityLabel={option.title}
            accessibilityState={{ checked: selected, disabled: !usable }}
            disabled={!usable}
            onPress={() => onChange(option.id)}
            className={`flex-row items-start gap-3 bg-mv-panel rounded-xl p-3.5 border-2 ${selected ? "border-mv-accent" : "border-transparent"} ${
              option.enabled ? "" : "opacity-50"
            }`}
          >
            <View className="w-11 h-11 rounded-md items-center justify-center" style={{ backgroundColor: option.tile }}>
              <option.Icon size={22} color={colors.background} strokeWidth={2.4} />
            </View>
            <View className="flex-1 gap-1">
              <View className="flex-row items-center flex-wrap gap-2">
                <Text variant="body-lg" weight="bold">
                  {option.title}
                </Text>
                {option.recommended ? (
                  <View className="rounded-sm px-1.5 py-0.5" style={{ backgroundColor: colors.accent }}>
                    <Text weight="bold" style={{ color: colors.accentInk, fontSize: 10, letterSpacing: 0.6 }}>
                      RECOMMENDED
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text variant="caption" muted style={{ lineHeight: 18 }}>
                {option.detail}
              </Text>
            </View>
            {checking ? (
              <ActivityIndicator size="small" color={colors.textMuted} />
            ) : selected ? (
              <View className="w-6 h-6 rounded-pill items-center justify-center" style={{ backgroundColor: colors.accent }}>
                <Check size={14} color={colors.accentInk} strokeWidth={3} />
              </View>
            ) : (
              <View className="w-6 h-6 rounded-pill" style={{ borderWidth: 2, borderColor: colors.lineStrong }} />
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
