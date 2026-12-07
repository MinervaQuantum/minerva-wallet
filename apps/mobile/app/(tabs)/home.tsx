import { Image, Pressable, View } from "react-native";
import { router, type Href } from "expo-router";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  ChevronDown,
  ChevronRight,
  Copy,
  Image as ImageIcon,
  KeyRound,
  Pickaxe,
  Repeat,
  ScanLine,
  Shield,
  ShieldCheck,
  Star,
  TrendingDown,
  TrendingUp,
  type LucideIcon,
} from "lucide-react-native";
import { PageContainer } from "@/components/PageContainer";
import { Text } from "@/components/Text";
import { WarningCard } from "@/components/WarningCard";
import { Button } from "@/components/Button";
import { PendingCard } from "@/components/PendingCard";
import { TokenLogo, MINERVA_HEAD_IMAGE } from "@/components/bold/TokenLogo";
import { IconTile } from "@/components/bold/IconTile";
import { useAccountSnapshot } from "@/hooks/useAccountSnapshot";
import { useTokenBalances } from "@/hooks/useTokenBalances";
import { formatTokenUnits } from "@minerva/evm";
import { useUpdateCheck } from "@/hooks/useUpdateCheck";
import { openExternalUrl } from "@/lib/externalActions";
import { copyText } from "@/lib/clipboard";
import { formatUsd, useMrvPrice } from "@/lib/prices";
import { colors } from "@minerva/ui-tokens";

const MINE_URL = "https://minervachain.org/network/";

function shortAddress(address?: string) {
  return address ? `${address.slice(0, 6)}…${address.slice(-4)}` : "…";
}

function HeaderButton({ Icon, label, onPress }: { Icon: LucideIcon; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="w-11 h-11 rounded-md bg-mv-panel items-center justify-center active:bg-mv-raised"
    >
      <Icon size={20} color={colors.text} strokeWidth={2} />
    </Pressable>
  );
}

function BalanceAction({ Icon, label, onPress, disabled, strong }: { Icon: LucideIcon; label: string; onPress: () => void; disabled?: boolean; strong?: boolean }) {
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

/** Home in the bold direction: gold balance card, quick actions, tokens with logos. Live data only. */
export default function Home() {
  const snapshot = useAccountSnapshot();
  const update = useUpdateCheck();
  const price = useMrvPrice(snapshot.account.chainId);
  const tokens = useTokenBalances({
    chainId: snapshot.chainId,
    rpcUrl: snapshot.rpcUrl,
    indexerUrl: snapshot.indexerUrl,
    address: snapshot.activeAddress,
    enabled: snapshot.accountReady,
  });
  const { account } = snapshot;
  const live = snapshot.status === "live";
  const loading = snapshot.status === "loading";
  const accountReady = snapshot.accountReady;
  const walletUnlocked = snapshot.walletStatus === "unlocked";
  const watchOnly = snapshot.isWatchOnly;
  const hashLadder = snapshot.keyType === "hash-ladder";
  const balanceIsZero = (snapshot.balanceWei ?? 0n) === 0n;
  const hasAnyToken = tokens.visible.some((t) => t.balance > 0n);

  const nativeAmount = snapshot.balanceWei !== undefined ? Number(snapshot.balanceWei) / 1e18 : undefined;
  const usd = price && nativeAmount !== undefined ? nativeAmount * price.usd : undefined;
  // The 24-hour change describes the USD value, so it shows only next to a USD figure.
  // The day's MRV price move only means something next to a balance; on zero it read as "+119% today".
  const change = usd !== undefined && !balanceIsZero ? price?.change24h : undefined;
  const headline = loading ? "…" : usd !== undefined ? formatUsd(usd) : `${snapshot.balanceNative} ${snapshot.nativeCurrencySymbol}`;
  const subline =
    usd !== undefined
      ? `${snapshot.balanceNative} ${snapshot.nativeCurrencySymbol}`
      : snapshot.chainName;

  return (
    <PageContainer>
      <View className="pt-3 gap-3">
        <View className="flex-row items-center gap-2.5">
          <Image source={MINERVA_HEAD_IMAGE} style={{ width: 36, height: 36, borderRadius: 12 }} />
          <Text variant="title" weight="bold" className="flex-1">
            Minerva
          </Text>
          <HeaderButton Icon={ScanLine} label="Scan a QR code" onPress={() => router.push("/scan-recipient" as Href)} />
          <HeaderButton Icon={Bell} label="Notifications" onPress={() => router.push("/notifications" as Href)} />
        </View>

        <View className="flex-row items-center gap-2.5 bg-mv-panel rounded-lg p-2 pr-1">
          <View className="w-10 h-10 rounded-md items-center justify-center" style={{ backgroundColor: hashLadder ? colors.mint : colors.violet }}>
            {hashLadder ? <KeyRound size={20} color={colors.background} strokeWidth={2.4} /> : <Star size={20} color={colors.background} strokeWidth={2.4} />}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Switch account" onPress={() => router.push("/(tabs)/accounts")} className="flex-1">
            <View className="flex-row items-center gap-1.5">
              <Text variant="body-lg" weight="bold" numberOfLines={1} className="flex-shrink">
                {account.label}
              </Text>
              <ChevronDown size={14} color={colors.textMuted} strokeWidth={2.6} />
            </View>
            <Text variant="caption" muted>
              {accountReady ? shortAddress(account.address) : "Loading account…"}
              {watchOnly ? " · watch-only" : ""}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Copy address"
            disabled={!accountReady}
            onPress={() => void copyText(account.address, "Address")}
            className="w-11 h-11 rounded-md items-center justify-center active:bg-mv-raised"
          >
            <Copy size={18} color={colors.textMuted} strokeWidth={2} />
          </Pressable>
        </View>

        <View className="rounded-xxl px-4 pt-5 pb-4 gap-1" style={{ backgroundColor: colors.accent }}>
          <View className="flex-row items-center justify-between">
            <Text variant="caption" weight="bold" style={{ color: colors.accentInk }}>
              Total balance
            </Text>
            <View className="flex-row items-center gap-1 rounded-pill px-2.5 py-1" style={{ backgroundColor: colors.accentInk }}>
              <Shield size={11} color={colors.accent} strokeWidth={2.8} />
              <Text weight="bold" style={{ color: colors.accent, fontSize: 10, letterSpacing: 0.6 }}>
                {hashLadder ? "HASH-BASED KEY" : "QUANTUM-SAFE"}
              </Text>
            </View>
          </View>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            className="font-display"
            style={{ color: colors.accentInk, fontSize: 42, lineHeight: 50, letterSpacing: -1.2, fontWeight: "700" }}
          >
            {headline}
          </Text>
          <View className="flex-row items-center gap-1.5">
            {change !== undefined ? (
              change >= 0 ? <TrendingUp size={14} color={colors.accentInk} strokeWidth={2.6} /> : <TrendingDown size={14} color={colors.accentInk} strokeWidth={2.6} />
            ) : null}
            <Text variant="caption" weight="bold" style={{ color: colors.accentInk }}>
              {subline}
              {change !== undefined ? ` · ${change >= 0 ? "+" : ""}${change.toFixed(2)}% today` : ""}
            </Text>
          </View>
          <View className="flex-row gap-1.5 mt-3">
            <BalanceAction strong Icon={ArrowUpRight} label="Send" onPress={() => router.push("/send")} disabled={!accountReady || watchOnly} />
            <BalanceAction Icon={ArrowDownLeft} label="Receive" onPress={() => router.push("/receive")} disabled={!accountReady} />
            <BalanceAction Icon={Repeat} label="Bridge" onPress={() => router.push("/bridge")} />
            <BalanceAction Icon={ShieldCheck} label="Secure" onPress={() => router.push("/(tabs)/security")} />
          </View>
        </View>

        {update.status === "ok" && update.result.updateAvailable ? (
          <Pressable onPress={() => openExternalUrl(update.result.manifest.baseUrl)}>
            <WarningCard
              severity="info"
              title={`Minerva Wallet ${update.result.latest} is available`}
              detail={`Installed ${update.result.current}. Downloads carry SHA256SUMS signed with ML-DSA-65.`}
            />
          </Pressable>
        ) : null}
        {!live && !loading ? (
          <WarningCard severity="review" title="Offline: showing the last known state" detail={snapshot.error ?? "Couldn't reach the Minerva RPC. Check your connection or the RPC URL."} />
        ) : null}
        {watchOnly ? <WarningCard severity="info" title="Watch-only account" detail="Balances and activity are live. Switch to a key-backed account to send or sign." /> : null}
        {accountReady && !walletUnlocked && !watchOnly ? (
          <View className="gap-2">
            <WarningCard severity="info" title="Wallet locked" detail="Balance and address come from the encrypted profile. Unlock when you need to sign." />
            <Button size="block" variant="secondary" onPress={() => router.push("/unlock")}>
              Unlock wallet
            </Button>
          </View>
        ) : null}
        {!watchOnly && account.security.recovery !== "active" ? (
          <Pressable onPress={() => router.push("/recovery" as Href)}>
            <WarningCard severity="review" title="Back up your Recovery Kit" detail="Save it before you move significant funds. It is the only way back in on a new device." />
          </Pressable>
        ) : null}

        <PendingCard
          items={snapshot.pending}
          canManage={walletUnlocked && !hashLadder}
          onSpeedUp={snapshot.speedUpTransaction}
          onCancel={snapshot.cancelTransaction}
        />

        <Pressable onPress={() => openExternalUrl(MINE_URL)} className="flex-row items-center gap-3 bg-mv-panel rounded-lg p-3 active:bg-mv-raised">
          <IconTile Icon={Pickaxe} tone="raised" />
          <Text variant="caption" className="flex-1" style={{ lineHeight: 18 }}>
            <Text variant="caption" weight="bold">
              Mine MRV at home.{" "}
            </Text>
            One command turns a spare computer into a node.
          </Text>
          <ChevronRight size={16} color={colors.textMuted} strokeWidth={2.4} />
        </Pressable>

        <View className="flex-row items-center justify-between mt-2 px-1">
          <Text variant="title" weight="bold">
            Your tokens
          </Text>
          <Pressable onPress={() => router.push("/tokens" as Href)} hitSlop={10}>
            <Text variant="caption" weight="bold" style={{ color: colors.accent }}>
              Manage
            </Text>
          </Pressable>
        </View>

        <View className="gap-2">
          <View className="flex-row items-center gap-3 bg-mv-panel rounded-lg px-3.5 py-3">
            <TokenLogo token="mrv" chain="minerva" />
            <View className="flex-1">
              <Text variant="body-lg" weight="bold">
                Minerva
              </Text>
              <Text variant="caption" muted>
                {loading ? "…" : `${snapshot.balanceNative} ${snapshot.nativeCurrencySymbol}`}
              </Text>
            </View>
            <View className="items-end">
              <Text variant="body-lg" weight="bold">
                {usd !== undefined ? formatUsd(usd) : `${snapshot.balanceNative}`}
              </Text>
              {change !== undefined ? (
                <Text variant="caption" weight="bold" style={{ color: change >= 0 ? colors.mint : colors.coral }}>
                  {change >= 0 ? "+" : ""}
                  {change.toFixed(2)}%
                </Text>
              ) : (
                <Text variant="caption" muted>
                  {snapshot.chainName}
                </Text>
              )}
            </View>
          </View>
          {tokens.visible.map((token) => (
            <Pressable
              key={token.address}
              onPress={() => router.push({ pathname: "/token-detail", params: { address: token.address } } as Href)}
              className="flex-row items-center gap-3 bg-mv-panel rounded-lg px-3.5 py-3 active:bg-mv-raised"
            >
              <TokenLogo token={token.symbol} chain="minerva" />
              <View className="flex-1">
                <Text variant="body-lg" weight="bold" numberOfLines={1}>
                  {token.name || token.symbol}
                </Text>
                <Text variant="caption" muted>
                  {token.symbol}
                </Text>
              </View>
              <Text variant="body-lg" weight="bold">
                {token.error ? "—" : formatTokenUnits(token.balance, token.decimals)}
              </Text>
            </Pressable>
          ))}
          {balanceIsZero && !hasAnyToken && live ? (
            <Text variant="caption" muted className="px-1">
              Your account is ready. Receive {snapshot.nativeCurrencySymbol} at your Minerva address, or bridge it in from Robinhood Chain.
            </Text>
          ) : null}
          {tokens.status === "loading" && tokens.tokens.length === 0 ? (
            <Text variant="caption" muted className="px-1">
              Looking for tokens…
            </Text>
          ) : null}
        </View>

        <Pressable onPress={() => router.push("/nfts" as Href)} className="flex-row items-center gap-3 bg-mv-panel rounded-lg p-3 active:bg-mv-raised">
          <IconTile Icon={ImageIcon} tone="violet" />
          <View className="flex-1">
            <Text variant="body-lg" weight="bold">
              Collectibles
            </Text>
            <Text variant="caption" muted>
              NFTs held by this account
            </Text>
          </View>
          <ChevronRight size={16} color={colors.textMuted} strokeWidth={2.4} />
        </Pressable>
      </View>
    </PageContainer>
  );
}
