import { Pressable, View } from "react-native";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { ArrowDownLeft, ArrowUpRight, Binary, ExternalLink, Eye, EyeOff, FileCode2, Search, type LucideIcon } from "lucide-react-native";
import { PageContainer } from "@/components/PageContainer";
import { PageHeader } from "@/components/PageHeader";
import { Text } from "@/components/Text";
import { WarningCard } from "@/components/WarningCard";
import { TokenLogo } from "@/components/bold/TokenLogo";
import { InfoRow } from "@/components/bold/activity/InfoRow";
import { useAccountSnapshot } from "@/hooks/useAccountSnapshot";
import { useTokenBalances } from "@/hooks/useTokenBalances";
import { setTokenHidden } from "@/lib/tokens";
import { openExternalUrl } from "@/lib/externalActions";
import { explorerAddressUrl, formatTokenUnits } from "@minerva/evm";
import { colors } from "@minerva/ui-tokens";

/** Same shape as Home's balance-card actions: ink-on-gold for the strong one, tinted for the rest. */
function HeroAction({ Icon, label, onPress, disabled, strong }: { Icon: LucideIcon; label: string; onPress: () => void; disabled?: boolean; strong?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      className={`flex-1 items-center gap-1.5 rounded-lg py-2.5 ${disabled ? "opacity-40" : ""}`}
      style={{ backgroundColor: strong ? colors.accentInk : "rgba(26,20,8,0.12)" }}
    >
      <Icon size={22} color={strong ? colors.accent : colors.accentInk} strokeWidth={2.4} />
      <Text variant="caption" weight="bold" style={{ color: strong ? colors.accent : colors.accentInk }}>
        {label}
      </Text>
    </Pressable>
  );
}

function CardAction({ Icon, label, onPress }: { Icon: LucideIcon; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="flex-1 flex-row items-center justify-center gap-1.5 h-11 rounded-md bg-mv-raised active:opacity-70"
    >
      <Icon size={16} color={colors.text} strokeWidth={2.4} />
      <Text variant="caption" weight="bold">
        {label}
      </Text>
    </Pressable>
  );
}

export default function TokenDetail() {
  const snapshot = useAccountSnapshot();
  const params = useLocalSearchParams<{ address?: string }>();
  const balances = useTokenBalances({
    chainId: snapshot.chainId,
    rpcUrl: snapshot.rpcUrl,
    indexerUrl: snapshot.indexerUrl,
    address: snapshot.activeAddress,
    enabled: snapshot.accountReady,
  });
  const token = balances.tokens.find((t) => t.address.toLowerCase() === params.address?.toLowerCase());
  const canSend = snapshot.walletStatus === "unlocked" && Boolean(token) && (token?.balance ?? 0n) > 0n;

  if (!token) {
    return (
      <PageContainer>
        <PageHeader title="Token" showBack centerTitle />
        <WarningCard severity="info" title={balances.status === "loading" ? "Loading token…" : "Token not tracked"} detail="Add it from the Tokens screen." />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <PageHeader title={token.symbol} showBack centerTitle />
      <View className="gap-4">
        <View className="rounded-xxl px-4 pt-5 pb-4 gap-1" style={{ backgroundColor: colors.accent }}>
          <View className="flex-row items-center gap-3 mb-2">
            <TokenLogo token={token.symbol} chain="minerva" size={44} />
            <View className="flex-1">
              <Text variant="body-lg" weight="bold" numberOfLines={1} style={{ color: colors.accentInk }}>
                {token.name || token.symbol}
              </Text>
              <Text variant="caption" weight="bold" style={{ color: colors.accentInk, opacity: 0.7 }}>
                {snapshot.chainName}
              </Text>
            </View>
          </View>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            className="font-display"
            style={{ color: colors.accentInk, fontSize: 42, lineHeight: 50, letterSpacing: -1.2, fontWeight: "700" }}
          >
            {token.error ? "—" : formatTokenUnits(token.balance, token.decimals)}
          </Text>
          <Text variant="caption" weight="bold" style={{ color: colors.accentInk }}>
            {token.symbol}
          </Text>
          <View className="flex-row gap-1.5 mt-3">
            <HeroAction
              strong
              Icon={ArrowUpRight}
              label="Send"
              disabled={!canSend}
              onPress={() => router.push({ pathname: "/send", params: { token: token.address } } as Href)}
            />
            <HeroAction Icon={ArrowDownLeft} label="Receive" onPress={() => router.push("/receive")} />
          </View>
        </View>

        {token.error ? <WarningCard severity="review" title="Balance unavailable" detail={token.error} /> : null}
        {snapshot.walletStatus === "watch-only" ? (
          <WarningCard severity="info" title="Watch-only account" detail="Switch to a key-backed account to send tokens." />
        ) : null}

        <Text variant="title" weight="bold" className="mt-2 px-1">
          Contract
        </Text>
        <View className="bg-mv-panel rounded-lg px-3.5 pt-2 pb-3.5">
          <InfoRow Icon={FileCode2} label="Address" value={`${token.address.slice(0, 10)}…${token.address.slice(-8)}`} />
          <InfoRow Icon={Binary} label="Decimals" value={String(token.decimals)} />
          <InfoRow Icon={Search} label="Source" value={token.source === "custom" ? "Added by you" : "Found by the indexer"} />
          <View className="flex-row gap-2 mt-2">
            <CardAction Icon={ExternalLink} label="Explorer" onPress={() => openExternalUrl(explorerAddressUrl(token.address, snapshot.chainId))} />
            <CardAction
              Icon={token.hidden ? Eye : EyeOff}
              label={token.hidden ? "Show on Home" : "Hide from Home"}
              onPress={() => setTokenHidden(snapshot.chainId, token.address, !token.hidden)}
            />
          </View>
        </View>
      </View>
    </PageContainer>
  );
}
