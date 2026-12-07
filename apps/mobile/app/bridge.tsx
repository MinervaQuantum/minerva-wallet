import { useState } from "react";
import { Image, Pressable, View } from "react-native";
import { router, type Href } from "expo-router";
import { ArrowUpDown, Clock, ExternalLink, Globe, Percent, ShieldCheck, type LucideIcon } from "lucide-react-native";
import { PageContainer } from "@/components/PageContainer";
import { PageHeader } from "@/components/PageHeader";
import { Text } from "@/components/Text";
import { Button } from "@/components/Button";
import { WarningCard } from "@/components/WarningCard";
import { IconTile } from "@/components/bold/IconTile";
import { TokenLogo, MINERVA_HEAD_IMAGE } from "@/components/bold/TokenLogo";
import { useAccountSnapshot } from "@/hooks/useAccountSnapshot";
import { openExternalUrl } from "@/lib/externalActions";
import { MINERVA_MAINNET_CHAIN_ID } from "@minerva/evm";
import { colors } from "@minerva/ui-tokens";

const MAINNET_BRIDGE_URL = "https://mainnet.minervachain.org/bridge";
const TESTNET_BRIDGE_URL = "https://testnet.minervachain.org/bridge";

type Side = "minerva" | "robinhood";

/** Bridge facts as published for the live Minerva ↔ Robinhood Chain bridge. */
const ROUTES: Record<Side, { to: Side; arrives: string; note: string }> = {
  minerva: { to: "robinhood", arrives: "~1 hour", note: "Releases on Robinhood Chain after 360 Minerva blocks, about an hour." },
  robinhood: { to: "minerva", arrives: "~15 s", note: "Arrives on Minerva in about 15 seconds, for up to 1,000 MRV." },
};

function ChainPill({ side }: { side: Side }) {
  return (
    <View className="flex-row items-center gap-2 bg-mv-raised rounded-md py-1.5 pl-1.5 pr-3">
      {side === "minerva" ? (
        <Image source={MINERVA_HEAD_IMAGE} style={{ width: 28, height: 28, borderRadius: 9 }} />
      ) : (
        // Stand-in until the token registry serves the official Robinhood Chain logo (same as TokenLogo).
        <View style={{ width: 28, height: 28, borderRadius: 9, backgroundColor: "#c3f53c", alignItems: "center", justifyContent: "center" }}>
          <Text weight="bold" style={{ fontSize: 10, color: colors.background }}>
            RH
          </Text>
        </View>
      )}
      <Text variant="body" weight="bold">
        {side === "minerva" ? "Minerva" : "Robinhood"}
      </Text>
    </View>
  );
}

function ChainCard({ label, side, aside, footnote }: { label: string; side: Side; aside?: string; footnote?: string }) {
  return (
    <View className="bg-mv-panel rounded-xl px-4 py-3.5 gap-2.5">
      <View className="flex-row justify-between">
        <Text variant="caption" weight="semibold" muted>
          {label}
        </Text>
        {aside ? (
          <Text variant="caption" weight="semibold" muted numberOfLines={1}>
            {aside}
          </Text>
        ) : null}
      </View>
      <View className="flex-row items-center gap-2.5">
        <ChainPill side={side} />
        <Text className="font-display flex-1 text-right" style={{ fontSize: 30, lineHeight: 38, fontWeight: "700" }}>
          MRV
        </Text>
      </View>
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-1.5">
          <TokenLogo token="mrv" size={16} />
          <Text variant="caption" muted>
            {side === "minerva" ? "Native MRV" : "ERC-20 MRV"}
          </Text>
        </View>
        {footnote ? (
          <Text variant="caption" muted>
            {footnote}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

function Fact({ Icon, label, value }: { Icon: LucideIcon; label: string; value: string }) {
  return (
    <View className="flex-1 bg-mv-panel rounded-lg p-3 gap-1.5">
      <IconTile Icon={Icon} tone="accent" size={32} />
      <Text variant="caption" weight="semibold" muted className="mt-0.5">
        {label}
      </Text>
      <Text variant="body-lg" weight="bold" numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

/** The wallet has no native bridge flow: this screen shows the route and its facts, then hands
 *  off to the Minerva Bridge web app (in the in-wallet browser, or the system browser). */
export default function Bridge() {
  const snapshot = useAccountSnapshot();
  const [from, setFrom] = useState<Side>("robinhood");
  const route = ROUTES[from];
  const mainnet = snapshot.chainId === MINERVA_MAINNET_CHAIN_ID;
  const bridgeUrl = mainnet ? MAINNET_BRIDGE_URL : TESTNET_BRIDGE_URL;
  const minervaBalance = snapshot.accountReady ? `Balance ${snapshot.balanceNative} ${snapshot.nativeCurrencySymbol}` : undefined;

  return (
    <PageContainer>
      <PageHeader title="Bridge" showBack centerTitle />

      <View className="gap-3">
        <View>
          <ChainCard label="From" side={from} aside={from === "minerva" ? minervaBalance : undefined} />
          <View style={{ height: 6, alignItems: "center", zIndex: 1, elevation: 1 }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Switch direction"
              onPress={() => setFrom(route.to)}
              className="active:opacity-80"
              style={{
                position: "absolute",
                top: -21,
                width: 48,
                height: 48,
                borderRadius: 16,
                borderWidth: 5,
                borderColor: colors.background,
                backgroundColor: colors.accent,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <ArrowUpDown size={20} color={colors.accentInk} strokeWidth={2.6} />
            </Pressable>
          </View>
          <ChainCard
            label="To"
            side={route.to}
            aside={route.to === "minerva" ? minervaBalance : undefined}
            footnote="after the 0.30% fee"
          />
        </View>

        <View className="flex-row gap-2">
          <Fact Icon={Percent} label="Fee" value="0.30%" />
          <Fact Icon={Clock} label="Arrives" value={route.arrives} />
          <Fact Icon={ShieldCheck} label="Guardians" value="2 of 3" />
        </View>

        <Text variant="caption" muted className="px-1">
          {route.note} Each transfer is signed off by 2 of 3 quantum-safe guardians.
        </Text>

        {!mainnet ? (
          <WarningCard severity="info" title="You are on testnet" detail="This opens the testnet bridge. Testnet fees and times can differ." />
        ) : null}

        <Pressable
          onPress={() => openExternalUrl(bridgeUrl)}
          className="flex-row items-center gap-3 bg-mv-panel rounded-lg p-3 active:bg-mv-raised"
        >
          <IconTile Icon={Globe} tone="raised" />
          <View className="flex-1">
            <Text variant="body" weight="bold">
              Minerva Bridge
            </Text>
            <Text variant="caption" muted numberOfLines={1}>
              {bridgeUrl.replace("https://", "")}
            </Text>
          </View>
          <View className="flex-row items-center gap-1.5 h-9 px-3 rounded-md bg-mv-raised">
            <ExternalLink size={14} color={colors.accent} strokeWidth={2.4} />
            <Text variant="caption" weight="bold" style={{ color: colors.accent }}>
              Browser
            </Text>
          </View>
        </Pressable>

        <Text variant="caption" muted className="px-1">
          You pick the amount and sign on the bridge page. Connect your Robinhood Chain wallet there.
        </Text>

        <Button size="block" onPress={() => router.push({ pathname: "/dapp-browser", params: { url: bridgeUrl } } as Href)}>
          Open the bridge
        </Button>
        <Button variant="tertiary" onPress={() => router.replace("/(tabs)/home")}>
          Back to Home
        </Button>
      </View>
    </PageContainer>
  );
}
