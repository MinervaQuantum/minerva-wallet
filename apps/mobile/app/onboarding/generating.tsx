import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { router } from "expo-router";
import { Check } from "lucide-react-native";
import { PageContainer } from "@/components/PageContainer";
import { Text } from "@/components/Text";
import { BrandTile } from "@/components/bold/settings/BrandTile";
import { colors } from "@minerva/ui-tokens";

export default function Generating() {
  const [done, setDone] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setDone(true), 1100);
    const t2 = setTimeout(() => router.replace("/onboarding/address"), 1700);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  return (
    <PageContainer scrollable={false}>
      <View className="flex-1 items-center justify-center gap-6">
        <View>
          <BrandTile size={120} />
          <View
            className="absolute items-center justify-center rounded-pill"
            style={{ right: -10, bottom: -10, width: 44, height: 44, backgroundColor: done ? colors.mint : colors.raised, borderWidth: 4, borderColor: colors.background }}
          >
            {done ? <Check size={20} color={colors.background} strokeWidth={3} /> : <ActivityIndicator size="small" color={colors.accent} />}
          </View>
        </View>
        <View className="gap-2 items-center">
          <Text className="font-display text-center" weight="bold" style={{ fontSize: 28, lineHeight: 34 }}>
            {done ? "Account ready" : "Creating your account"}
          </Text>
          <Text variant="body" muted className="text-center px-8">
            {done ? "Your 0x address is ready." : "Working out your Minerva 0x address."}
          </Text>
        </View>
      </View>
    </PageContainer>
  );
}
