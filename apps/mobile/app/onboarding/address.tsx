import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import QRCode from "react-native-qrcode-svg";
import { colors } from "@minerva/ui-tokens";
import { Copy, Globe, Info, Share2 } from "lucide-react-native";
import { PageContainer } from "@/components/PageContainer";
import { Text } from "@/components/Text";
import { Badge } from "@/components/Badge";
import { IconAction } from "@/components/IconAction";
import { AddressDisplay } from "@/components/AddressDisplay";
import { QrFrame } from "@/components/QrFrame";
import { ChainPickerSheet } from "@/components/sheets/ChainPickerSheet";
import { ShareSheet } from "@/components/sheets/ShareSheet";
import { CopySheet } from "@/components/sheets/CopySheet";
import { WarningCard } from "@/components/WarningCard";
import { useAccountSnapshot } from "@/hooks/useAccountSnapshot";
import { copyText } from "@/lib/clipboard";
import { IconTile } from "@/components/bold/IconTile";
import { StepHeader } from "@/components/bold/settings/StepHeader";
import { ActionButton } from "@/components/bold/settings/ActionButton";

/** First-time view of the new account address (step 2 of 3). */
export default function YourAddress() {
  const snapshot = useAccountSnapshot();
  const { account } = snapshot;
  const accountReady = snapshot.accountReady;
  const [chain, setChain] = useState("");
  const [copyOpen, setCopyOpen] = useState(false);
  const [chainOpen, setChainOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const copyAddress = async () => {
    if (!accountReady) return;
    if (await copyText(account.address, "Address")) setCopyOpen(true);
  };

  return (
    <PageContainer>
      <StepHeader step={2} total={3} title="Your 0x address" intro="Share it to receive MRV and tokens." />

      <View className="gap-6">
        <View className="items-center">
          <QrFrame>
            {accountReady ? (
              <QRCode value={account.address} size={200} color={colors.text} backgroundColor="transparent" />
            ) : (
              <View className="w-[200px] h-[200px] items-center justify-center px-6">
                <Text variant="body" muted className="text-center">
                  Loading your Minerva Account address…
                </Text>
              </View>
            )}
          </QrFrame>
          <View className="mt-5 items-center gap-2">
            {accountReady ? (
              <AddressDisplay address={account.address} />
            ) : (
              <Text variant="mono" muted>
                —
              </Text>
            )}
            <Badge label={account.security.mode} />
          </View>
        </View>

        <View className="flex-row gap-3">
          <IconAction label="Copy" Icon={Copy} onPress={copyAddress} disabled={!accountReady} />
          <IconAction label={chain || snapshot.chainName} Icon={Globe} onPress={() => setChainOpen(true)} />
          <IconAction label="Share" Icon={Share2} onPress={() => setShareOpen(true)} disabled={!accountReady} />
        </View>

        {!account.deployed ? (
          <WarningCard
            severity="info"
            title="Counterfactual address"
            detail="Your address is reserved. It deploys on chain the first time you confirm a supported action."
          />
        ) : null}

        <View className="flex-row items-start gap-3 bg-mv-panel rounded-lg p-3.5">
          <IconTile Icon={Info} tone="violet" size={36} />
          <Text variant="body" muted className="flex-1">
            This is your Minerva smart account. It looks like any 0x address, and Minerva's programmable validation
            handles security underneath.
          </Text>
        </View>

        <ActionButton label="Continue" onPress={() => router.push("/onboarding/summary")} disabled={!accountReady} />

      </View>

      <ChainPickerSheet
        visible={chainOpen}
        onDismiss={() => setChainOpen(false)}
        selected={chain || snapshot.chainName}
        onSelect={setChain}
      />
      <ShareSheet
        visible={shareOpen && accountReady}
        onDismiss={() => setShareOpen(false)}
        payload={accountReady ? account.address : ""}
        onCopied={() => setCopyOpen(true)}
      />
      <CopySheet visible={copyOpen} onDismiss={() => setCopyOpen(false)} label="Address" />
    </PageContainer>
  );
}
