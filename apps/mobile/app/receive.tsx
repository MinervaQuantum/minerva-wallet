import { useState } from "react";
import { Image, Modal, Pressable, View } from "react-native";
import QRCode from "react-native-qrcode-svg";
import { ChevronDown, Copy, Gift, Info, Maximize2, Share2, type LucideIcon } from "lucide-react-native";
import { PageContainer } from "@/components/PageContainer";
import { PageHeader } from "@/components/PageHeader";
import { Text } from "@/components/Text";
import { Badge } from "@/components/Badge";
import { WarningCard } from "@/components/WarningCard";
import { MINERVA_HEAD_IMAGE } from "@/components/bold/TokenLogo";
import { CheckAddress } from "@/components/bold/send/CheckAddress";
import { ChainPickerSheet } from "@/components/sheets/ChainPickerSheet";
import { ShareSheet } from "@/components/sheets/ShareSheet";
import { CopySheet } from "@/components/sheets/CopySheet";
import { useAccountSnapshot } from "@/hooks/useAccountSnapshot";
import { colors } from "@minerva/ui-tokens";
import { copyText } from "@/lib/clipboard";
import { MINERVA_MAINNET_CHAIN_ID } from "@minerva/evm";

/** A wide rounded button: gold when `strong`, card colour otherwise. */
function WideAction({ Icon, label, onPress, disabled, strong }: { Icon: LucideIcon; label: string; onPress: () => void; disabled?: boolean; strong?: boolean }) {
  const fg = strong ? colors.accentInk : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      className={`flex-1 h-[52px] rounded-lg flex-row items-center justify-center gap-2 ${strong ? "bg-mv-accent active:bg-[#d9a93a]" : "bg-mv-panel active:bg-mv-raised"} ${disabled ? "opacity-40" : ""}`}
    >
      <Icon size={18} color={fg} strokeWidth={2.4} />
      <Text variant="body-lg" weight="bold" style={{ color: fg }}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Receive in the bold direction: a light QR card, the address with its ends highlighted, Copy and Share. */
export default function Receive() {
  const snapshot = useAccountSnapshot();
  // The faucet only exists on testnet.
  const onTestnet = snapshot.chainId !== MINERVA_MAINNET_CHAIN_ID;
  const { account } = snapshot;
  const accountReady = snapshot.accountReady;
  const [chain, setChain] = useState("");
  const [copyOpen, setCopyOpen] = useState(false);
  const [chainOpen, setChainOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);

  const copyAddress = async () => {
    if (!accountReady) return;
    if (await copyText(account.address, "Address")) setCopyOpen(true);
  };

  return (
    <PageContainer>
      <PageHeader title="Receive" eyebrow="02 / Receive" showBack centerTitle trailing={<View className="w-11" />} />

      <View className="gap-4">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Choose network"
          onPress={() => setChainOpen(true)}
          className="flex-row items-center gap-2.5 self-center bg-mv-panel rounded-pill pl-1.5 pr-4 h-11 active:bg-mv-raised"
        >
          <Image source={MINERVA_HEAD_IMAGE} style={{ width: 30, height: 30, borderRadius: 10 }} />
          <Text variant="body" weight="bold">
            {chain || snapshot.chainName}
          </Text>
          <ChevronDown size={16} color={colors.textMuted} strokeWidth={2.6} />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Show a bigger QR code"
          onPress={() => accountReady && setQrOpen(true)}
          className="self-center items-center gap-3.5 p-5"
          style={{ backgroundColor: colors.text, borderRadius: 32 }}
        >
          {accountReady ? (
            <QRCode
              value={account.address}
              size={232}
              color={colors.background}
              backgroundColor="transparent"
              ecl="H"
              logo={MINERVA_HEAD_IMAGE}
              logoSize={48}
              logoBackgroundColor={colors.text}
              logoMargin={4}
              logoBorderRadius={14}
            />
          ) : (
            <View className="w-[232px] h-[232px] items-center justify-center px-6">
              <Text variant="body" className="text-center" style={{ color: colors.background }}>
                Loading your Minerva Account address…
              </Text>
            </View>
          )}
          <Text variant="body-lg" weight="bold" style={{ color: colors.background }}>
            {account.label}
          </Text>
        </Pressable>

        <View className="bg-mv-panel rounded-lg px-4 py-3.5 gap-2">
          <Text variant="caption" weight="bold" muted style={{ fontSize: 12 }}>
            Your Minerva address
          </Text>
          {accountReady ? (
            <CheckAddress address={account.address} />
          ) : (
            <Text variant="mono" muted>
              —
            </Text>
          )}
          <View className="flex-row flex-wrap gap-2 mt-1">
            <Badge label={account.security.mode} />
            <Badge label={snapshot.deploymentLabel} />
          </View>
        </View>

        <View className="flex-row gap-2">
          <WideAction strong Icon={Copy} label="Copy" onPress={() => void copyAddress()} disabled={!accountReady} />
          <WideAction Icon={Share2} label="Share" onPress={() => setShareOpen(true)} disabled={!accountReady} />
        </View>
        <View className="flex-row gap-2">
          <WideAction Icon={Maximize2} label="Big QR" onPress={() => setQrOpen(true)} disabled={!accountReady} />
          {onTestnet ? (
            <WideAction
              Icon={Gift}
              label={snapshot.faucetStatus === "requesting" ? "Funding…" : "Faucet"}
              onPress={snapshot.requestFaucet}
              disabled={!accountReady || snapshot.faucetStatus === "requesting"}
            />
          ) : null}
        </View>

        <View className="flex-row items-start gap-2.5 rounded-lg p-3.5" style={{ backgroundColor: "rgba(242,193,78,0.10)" }}>
          <Info size={18} color={colors.accent} strokeWidth={2.2} style={{ marginTop: 1 }} />
          <Text variant="body" className="flex-1">
            Only Minerva assets belong at this address. Send to it on{" "}
            <Text variant="body" weight="bold">
              {snapshot.chainName}
            </Text>{" "}
            only. Coins sent on another chain can be lost.
          </Text>
        </View>

        {snapshot.status === "fallback" ? (
          <WarningCard
            severity="warning"
            title="Live state unavailable"
            detail={snapshot.error ?? "The address is stored locally, but the RPC is not responding."}
          />
        ) : null}
        {snapshot.faucetStatus === "error" ? (
          <WarningCard
            severity="warning"
            title="Faucet unavailable"
            detail={snapshot.faucetError ?? "The faucet did not return funds."}
          />
        ) : null}

        <Text variant="caption" muted className="px-1 text-center">
          This is your Minerva Account address. It looks like a normal 0x address, but every action is checked with your account's post-quantum security.
        </Text>
      </View>

      <Modal visible={qrOpen && accountReady} transparent animationType="fade" onRequestClose={() => setQrOpen(false)}>
        <Pressable className="flex-1 bg-black/80 items-center justify-center px-6" onPress={() => setQrOpen(false)}>
          <View className="items-center gap-4 p-6" style={{ backgroundColor: colors.text, borderRadius: 32 }}>
            <Text variant="title" weight="bold" style={{ color: colors.background }}>
              {account.label}
            </Text>
            <QRCode
              value={account.address}
              size={280}
              color={colors.background}
              backgroundColor="transparent"
              ecl="H"
              logo={MINERVA_HEAD_IMAGE}
              logoSize={56}
              logoBackgroundColor={colors.text}
              logoMargin={4}
              logoBorderRadius={16}
            />
            <View className="max-w-[280px]">
              <CheckAddress address={account.address} color={colors.background} highlight={colors.violet} />
            </View>
            <Text variant="caption" className="text-center" style={{ color: colors.background }}>
              Tap anywhere to close.
            </Text>
          </View>
        </Pressable>
      </Modal>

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
