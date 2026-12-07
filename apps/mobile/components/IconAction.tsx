import { Pressable, View } from "react-native";
import { LucideIcon } from "lucide-react-native";
import { Text } from "./Text";
import { colors } from "@minerva/ui-tokens";

interface Props {
  label: string;
  Icon: LucideIcon;
  onPress?: () => void;
  disabled?: boolean;
}

/** Bold direction: a rounded card-colour tile with a gold icon, caption below. */
export function IconAction({ label, Icon, onPress, disabled }: Props) {
  return (
    <View className={`items-center gap-2 flex-1 ${disabled ? "opacity-40" : ""}`}>
      <Pressable
        disabled={disabled}
        onPress={onPress}
        className="w-14 h-14 rounded-md bg-mv-panel items-center justify-center active:bg-mv-raised"
      >
        <Icon size={22} color={colors.accent} strokeWidth={2.2} />
      </Pressable>
      <Text variant="caption" weight="medium" className="text-center">
        {label}
      </Text>
    </View>
  );
}
