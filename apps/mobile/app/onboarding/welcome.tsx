import { View } from "react-native";
import { router } from "expo-router";
import { KeyRound, Link2, Plus, RotateCcw, ShieldCheck, Wallet, type LucideIcon } from "lucide-react-native";
import { colors } from "@minerva/ui-tokens";
import { PageContainer } from "@/components/PageContainer";
import { Text } from "@/components/Text";
import { BrandTile } from "@/components/bold/settings/BrandTile";
import { ActionButton } from "@/components/bold/settings/ActionButton";

const POINTS: { Icon: LucideIcon; tile: string; text: string }[] = [
  { Icon: ShieldCheck, tile: colors.accent, text: "Post-quantum keys: ML-DSA-65 or hash-based" },
  { Icon: Wallet, tile: colors.violet, text: "A normal 0x address with smarter security" },
  { Icon: KeyRound, tile: colors.mint, text: "Recovery and key rotation keep your address" },
];

/** Decorative shapes behind the brand tile. */
function Confetti() {
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, height: 320 }}>
      <View style={{ position: "absolute", left: -44, top: 64, width: 110, height: 110, borderRadius: 34, backgroundColor: colors.violet, transform: [{ rotate: "-14deg" }] }} />
      <View style={{ position: "absolute", right: -34, top: 28, width: 92, height: 92, borderRadius: 46, backgroundColor: colors.accent }} />
      <View style={{ position: "absolute", right: 30, top: 186, width: 36, height: 36, borderRadius: 13, backgroundColor: colors.mint, transform: [{ rotate: "18deg" }] }} />
      <View style={{ position: "absolute", left: 30, top: 196, width: 22, height: 22, borderRadius: 12, backgroundColor: colors.coral }} />
    </View>
  );
}

/** First screen: the Minerva head on a gold tile, a short pitch, then create / recover / connect. */
export default function Welcome() {
  return (
    <PageContainer>
      <View>
        <Confetti />
        <View className="items-center pt-16">
          <View style={{ padding: 8, borderRadius: 56, backgroundColor: colors.background }}>
            <BrandTile size={148} />
          </View>
        </View>

        <View className="pt-7 gap-2.5">
          <Text className="font-display text-center" weight="bold" style={{ fontSize: 32, lineHeight: 37, letterSpacing: -0.5 }}>
            A wallet that stays safe when quantum computers arrive
          </Text>
          <Text variant="body" muted className="text-center px-2">
            Hold, send and bridge MRV with keys built for what comes after ECDSA.
          </Text>
        </View>

        <View className="gap-2 mt-6">
          {POINTS.map(({ Icon, tile, text }) => (
            <View key={text} className="flex-row items-center gap-3 bg-mv-panel rounded-lg px-3 py-2.5">
              <View className="w-9 h-9 rounded-md items-center justify-center" style={{ backgroundColor: tile }}>
                <Icon size={18} color={colors.background} strokeWidth={2.4} />
              </View>
              <Text variant="body" weight="semibold" className="flex-1">
                {text}
              </Text>
            </View>
          ))}
        </View>

        <View className="gap-2 mt-7">
          <ActionButton label="Create a new wallet" Icon={Plus} onPress={() => router.push("/onboarding/passcode")} />
          <ActionButton variant="secondary" label="Recover an account" Icon={RotateCcw} onPress={() => router.push("/onboarding/recovery-education")} />
          <ActionButton variant="tertiary" label="Connect an existing wallet" Icon={Link2} onPress={() => router.push("/connect-existing")} />
        </View>
      </View>
    </PageContainer>
  );
}
