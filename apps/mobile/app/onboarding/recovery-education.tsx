import { View } from "react-native";
import { router } from "expo-router";
import { Users, KeyRound, Smartphone, type LucideIcon } from "lucide-react-native";
import { PageContainer } from "@/components/PageContainer";
import { Text } from "@/components/Text";
import { IconTile, type TileTone } from "@/components/bold/IconTile";
import { StepHeader } from "@/components/bold/settings/StepHeader";
import { ActionButton } from "@/components/bold/settings/ActionButton";

const POINTS: { Icon: LucideIcon; tone: TileTone; title: string; detail: string }[] = [
  {
    Icon: Users,
    tone: "violet",
    title: "Guardians can help you recover",
    detail: "They cannot spend your funds. They can only help complete a recovery.",
  },
  {
    Icon: Smartphone,
    tone: "mint",
    title: "Devices and passkeys",
    detail: "Add more devices or passkeys so a lost phone never locks you out.",
  },
  {
    Icon: KeyRound,
    tone: "accent",
    title: "Your address stays the same",
    detail: "Recovery and key rotation keep your Minerva address.",
  },
];

export default function RecoveryEducation() {
  return (
    <PageContainer>
      <StepHeader
        showBack
        title="Set up recovery"
        intro="Recovery gets you back in if you lose a device, replace a key, or move to a safer way of signing."
      />

      <View className="gap-5">
        <View className="gap-2.5">
          {POINTS.map(({ Icon, tone, title, detail }) => (
            <View key={title} className="flex-row items-start gap-3 bg-mv-panel rounded-lg p-3.5">
              <IconTile Icon={Icon} tone={tone} />
              <View className="flex-1">
                <Text variant="body-lg" weight="bold">
                  {title}
                </Text>
                <Text variant="caption" muted className="mt-0.5">
                  {detail}
                </Text>
              </View>
            </View>
          ))}
        </View>

        <View className="gap-2 mt-2">
          <ActionButton label="Continue" onPress={() => router.push("/onboarding/account-label")} />
          <ActionButton variant="tertiary" label="Skip for now" onPress={() => router.push("/onboarding/account-label")} />
        </View>
      </View>
    </PageContainer>
  );
}
