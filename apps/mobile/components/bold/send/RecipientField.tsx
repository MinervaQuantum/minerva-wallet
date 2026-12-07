import { useState, type ReactNode } from "react";
import { Pressable, TextInput, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { ClipboardPaste, ScanLine, X } from "lucide-react-native";
import { colors } from "@minerva/ui-tokens";
import { Text } from "@/components/Text";

interface Props {
  value: string;
  onChangeText: (value: string) => void;
  onScan: () => void;
  /** Marks the field coral when the address is not valid. */
  invalid?: boolean;
}

function ToolButton({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      className="w-11 h-11 rounded-md bg-mv-raised items-center justify-center active:bg-mv-black"
    >
      {children}
    </Pressable>
  );
}

/** The "To" field: address input with Paste (or Clear) and Scan buttons inside the same card. */
export function RecipientField({ value, onChangeText, onScan, invalid }: Props) {
  const [focused, setFocused] = useState(false);
  const paste = async () => {
    try {
      const text = await Clipboard.getStringAsync();
      if (text) onChangeText(text.trim());
    } catch {
      // Clipboard read refused (browser permission): the field stays as typed.
    }
  };
  const borderColor = invalid ? colors.coral : focused ? colors.accent : "transparent";
  return (
    <View className="gap-1.5">
      <Text variant="caption" weight="bold" muted className="px-1" style={{ fontSize: 12 }}>
        To
      </Text>
      <View className="flex-row items-center gap-1.5 bg-mv-panel rounded-lg pl-3.5 pr-1.5 py-1.5" style={{ borderWidth: 2, borderColor }}>
        <TextInput
          accessibilityLabel="Recipient address"
          value={value}
          onChangeText={onChangeText}
          placeholder="Minerva address (0x…)"
          placeholderTextColor={colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className="flex-1 h-11 text-body-lg text-mv-bone"
          style={{ minWidth: 0 }}
        />
        {value.length > 0 ? (
          <ToolButton label="Clear address" onPress={() => onChangeText("")}>
            <X size={18} color={colors.text} strokeWidth={2.2} />
          </ToolButton>
        ) : (
          <ToolButton label="Paste address" onPress={() => void paste()}>
            <ClipboardPaste size={18} color={colors.text} strokeWidth={2.2} />
          </ToolButton>
        )}
        <ToolButton label="Scan a QR code" onPress={onScan}>
          <ScanLine size={18} color={colors.text} strokeWidth={2.2} />
        </ToolButton>
      </View>
    </View>
  );
}
