import { Pressable, View } from "react-native";
import { Card } from "@/components/Card";
import { Text } from "@/components/Text";
import type { MinervaKeyType } from "@/lib/pqDevWallet";
import { hashLadderOptionDetail, type HashLadderAvailability } from "@/lib/hashLadder";

interface Props {
  value: MinervaKeyType;
  onChange: (value: MinervaKeyType) => void;
  availability: HashLadderAvailability;
  disabled?: boolean;
}

/** Key type choice for a new account, worded as in the browser extension. ML-DSA-65 is the default. */
export function KeyTypePicker({ value, onChange, availability, disabled }: Props) {
  const options: { id: MinervaKeyType; title: string; detail: string; enabled: boolean }[] = [
    {
      id: "mldsa65",
      title: "ML-DSA-65 (standard)",
      detail: "Lattice-based. Signs transactions and messages, supports device keys. The default.",
      enabled: true,
    },
    {
      id: "hash-ladder",
      title: "Hash-based (MHL-1)",
      detail: hashLadderOptionDetail(availability),
      enabled: availability.active,
    },
  ];

  return (
    <View className="gap-2" accessibilityRole="radiogroup" accessibilityLabel="Key type">
      <Text variant="label" muted>
        Key type
      </Text>
      {options.map((option) => {
        const selected = value === option.id;
        const usable = option.enabled && !disabled;
        return (
          <Pressable
            key={option.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected, disabled: !usable }}
            disabled={!usable}
            onPress={() => onChange(option.id)}
          >
            <Card className={`${selected ? "border-mv-line-strong" : ""} ${option.enabled ? "" : "opacity-50"}`}>
              <Text variant="body" weight="semibold">
                {option.title}
              </Text>
              <Text variant="caption" muted className="mt-0.5">
                {option.detail}
              </Text>
            </Card>
          </Pressable>
        );
      })}
    </View>
  );
}
