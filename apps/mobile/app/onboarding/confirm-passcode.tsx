import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { router } from "expo-router";
import { colors } from "@minerva/ui-tokens";
import { Text } from "@/components/Text";

export default function ConfirmPasscode() {
  useEffect(() => {
    router.replace("/onboarding/passcode");
  }, []);

  return (
    <View className="flex-1 items-center justify-center bg-mv-black gap-3 px-8">
      <ActivityIndicator color={colors.accent} />
      <Text variant="body" weight="semibold" muted className="text-center">
        Opening account setup…
      </Text>
    </View>
  );
}
