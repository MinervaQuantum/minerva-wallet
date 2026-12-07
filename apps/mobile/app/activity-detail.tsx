import { View } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { ArrowDownLeft, ArrowUpRight, Coins, Fuel, Hash, ShieldCheck } from "lucide-react-native";
import { PageContainer } from "@/components/PageContainer";
import { PageHeader } from "@/components/PageHeader";
import { Text } from "@/components/Text";
import { Badge } from "@/components/Badge";
import { WarningCard } from "@/components/WarningCard";
import { Button } from "@/components/Button";
import { IconTile } from "@/components/bold/IconTile";
import { InfoRow } from "@/components/bold/activity/InfoRow";
import { activityAmount, activityIcon, activityTone, fullTime, statusBadge, type AnyActivity } from "@/components/bold/activity/activityStyle";
import { explorerTxUrl, openExternalUrl } from "@/lib/externalActions";
import { useAccountSnapshot } from "@/hooks/useAccountSnapshot";

type ActivityDetailItem = AnyActivity & {
  hash?: string;
  displayHash?: string;
  from?: string;
  to?: string;
  fee?: string;
  security?: string;
  amountLabel?: string;
  chainId?: number;
  explorerUrl?: string;
};

/** Real activity detail — resolves the item from live recorded wallet
 *  activity by id. If it isn't found (e.g. opened without context) it says
 *  so honestly instead of rendering a fabricated fixture. */
export default function ActivityDetail() {
  const params = useLocalSearchParams<{ id?: string }>();
  const snapshot = useAccountSnapshot();
  const item = snapshot.activity.find((a) => a.id === params.id) as ActivityDetailItem | undefined;

  if (!item) {
    return (
      <PageContainer>
        <PageHeader title="Activity" showBack centerTitle />
        <View className="gap-4">
          <WarningCard
            severity="info"
            title="Activity not found"
            detail="This entry isn't in the local or indexed activity feed. Open it from the Activity tab to see live details."
          />
          <Button size="block" variant="secondary" onPress={() => router.replace("/(tabs)/activity")}>
            Go to Activity
          </Button>
        </View>
      </PageContainer>
    );
  }

  const isSecurity = item.type === "security";
  const hash = item.hash;
  const displayHash = item.displayHash ?? (hash ? `${hash.slice(0, 6)}…${hash.slice(-4)}` : "—");
  const amount = activityAmount(item);
  const status = statusBadge(item);
  // The item's own badge ("Faucet", "PQ Native", …) adds to the status unless it repeats it.
  const extraBadge = item.badge && item.badge !== status?.label && !(status && ["Pending", "Failed"].includes(item.badge)) ? item.badge : undefined;

  return (
    <PageContainer>
      <PageHeader title="Activity" showBack centerTitle />

      <View className="gap-4">
        <View className="bg-mv-panel rounded-xxl items-center px-4 pt-6 pb-5 gap-2">
          <IconTile Icon={activityIcon[item.type]} tone={activityTone[item.type]} size={60} />
          <Text variant="body-lg" weight="bold" className="text-center mt-1">
            {item.title}
          </Text>
          {amount ? (
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              className="font-display text-center"
              style={{ color: amount.color, fontSize: 38, lineHeight: 46, letterSpacing: -1, fontWeight: "700" }}
            >
              {amount.text}
            </Text>
          ) : null}
          <Text variant="caption" muted>
            {fullTime(item)}
          </Text>
          {status || extraBadge ? (
            <View className="flex-row gap-1.5 mt-1">
              {status ? <Badge label={status.label} color={status.color} /> : null}
              {extraBadge ? <Badge label={extraBadge} /> : null}
            </View>
          ) : null}
        </View>

        <View className="bg-mv-panel rounded-lg px-3.5 py-2">
          <InfoRow Icon={ArrowUpRight} label="From" value={item.from ?? "Minerva Account"} middle />
          <InfoRow Icon={ArrowDownLeft} label="To" value={item.to ?? "Minerva Account"} middle />
          <InfoRow Icon={Coins} label="Asset" value={item.amountLabel ?? item.detail} />
          <InfoRow Icon={Fuel} label="Network fee" value={item.fee ?? (hash ? "MRV gas" : "—")} />
          <InfoRow Icon={ShieldCheck} label="Security" value={item.security ?? item.badge ?? "Account validation"} />
          <InfoRow Icon={Hash} label="Hash" value={displayHash} />
        </View>

        {isSecurity ? (
          <WarningCard
            severity="info"
            title="Account update"
            detail="This event changed your account settings. Nothing left your wallet."
          />
        ) : null}

        {hash ? (
          <Button
            size="block"
            onPress={() => openExternalUrl(item.explorerUrl ?? explorerTxUrl(hash, item.chainId ?? snapshot.account.chainId))}
          >
            View on explorer
          </Button>
        ) : null}
      </View>
    </PageContainer>
  );
}
