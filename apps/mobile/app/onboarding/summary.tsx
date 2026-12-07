import { View } from "react-native";
import { router } from "expo-router";
import { KeyRound, ShieldCheck, Wallet } from "lucide-react-native";
import { PageContainer } from "@/components/PageContainer";
import { Text } from "@/components/Text";
import { Badge } from "@/components/Badge";
import { WarningCard } from "@/components/WarningCard";
import { AddressDisplay } from "@/components/AddressDisplay";
import { AccountAvatar } from "@/components/bold/settings/AccountCard";
import { ActionButton } from "@/components/bold/settings/ActionButton";
import { GroupRow, SettingsGroup } from "@/components/bold/settings/SettingsGroup";
import { StepHeader } from "@/components/bold/settings/StepHeader";
import { useAccountSnapshot } from "@/hooks/useAccountSnapshot";

export default function SetupSummary() {
  const snapshot = useAccountSnapshot();
  const { account } = snapshot;
  const hashLadder = snapshot.keyType === "hash-ladder";

  return (
    <PageContainer>
      <StepHeader step={3} total={3} title="You're all set" intro="Here is your new Minerva Account." />

      <View className="gap-5">
        <View className="flex-row items-center gap-3 bg-mv-panel rounded-xl p-3">
          <AccountAvatar kind={hashLadder ? "hash-ladder" : "mldsa65"} />
          <View className="flex-1 gap-1">
            <Text variant="body-lg" weight="bold" numberOfLines={1}>
              {account.label}
            </Text>
            {snapshot.accountReady ? (
              <AddressDisplay address={account.address} />
            ) : (
              <Text variant="caption" muted>
                Loading account…
              </Text>
            )}
          </View>
          <Badge label={account.security.mode} />
        </View>

        <SettingsGroup>
          <GroupRow Icon={KeyRound} tone="accent" label="Recovery" value="Kit not exported yet" />
          <GroupRow Icon={ShieldCheck} tone="mint" label="Validation" value={hashLadder ? "MHL-1 hash-based signature" : "ML-DSA PQ signature"} />
        </SettingsGroup>

        <WarningCard
          severity="review"
          title="Export a Recovery Kit next"
          detail="Your wallet is ready. Export an encrypted Recovery Kit before you move significant funds."
        />

        <ActionButton label="Continue to Home" Icon={Wallet} onPress={() => router.replace("/(tabs)/home")} disabled={!snapshot.accountReady} />
      </View>
    </PageContainer>
  );
}
