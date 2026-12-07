import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { colors } from "@minerva/ui-tokens";
import { Text } from "@/components/Text";

/** Onboarding header: a back tile, an optional step bar ("2 of 3"), then a big title and intro. */
export function StepHeader({
  title,
  intro,
  step,
  total,
  showBack,
  onBack,
}: {
  title?: string;
  intro?: string;
  step?: number;
  total?: number;
  showBack?: boolean;
  onBack?: () => void;
}) {
  const hasSteps = step !== undefined && total !== undefined;
  return (
    <View className="pt-3 mb-5 gap-4">
      {showBack || hasSteps ? (
        <View className="flex-row items-center gap-3" style={{ minHeight: 44 }}>
          {showBack ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back"
              onPress={onBack ?? (() => router.back())}
              className="w-11 h-11 rounded-md bg-mv-panel items-center justify-center active:bg-mv-raised"
            >
              <ArrowLeft size={20} color={colors.text} strokeWidth={2.4} />
            </Pressable>
          ) : null}
          {hasSteps ? (
            <>
              <View className="flex-1 flex-row gap-1.5" accessibilityLabel={`Step ${step} of ${total}`}>
                {Array.from({ length: total }, (_, i) => (
                  <View key={i} className="flex-1 rounded-pill" style={{ height: 6, backgroundColor: i < step ? colors.accent : colors.raised }} />
                ))}
              </View>
              <Text variant="caption" weight="bold" muted style={{ minWidth: 44, textAlign: "right" }}>
                {step} of {total}
              </Text>
            </>
          ) : null}
        </View>
      ) : null}
      {title ? (
        <View className="gap-2">
          <Text className="font-display" weight="bold" style={{ fontSize: 30, lineHeight: 36, letterSpacing: -0.5 }}>
            {title}
          </Text>
          {intro ? (
            <Text variant="body" muted>
              {intro}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
