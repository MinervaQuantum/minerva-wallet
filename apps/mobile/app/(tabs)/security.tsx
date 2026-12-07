import { View } from "react-native";
import { router, type Href } from "expo-router";
import {
  ShieldCheck,
  KeyRound,
  RotateCw,
  AppWindow,
  AlertTriangle,
  Activity,
  Code2,
  Settings,
  Network,
  Smartphone,
  Gauge,
} from "lucide-react-native";
import { PageContainer } from "@/components/PageContainer";
import { PageHeader } from "@/components/PageHeader";
import { Text } from "@/components/Text";
import { Badge } from "@/components/Badge";
import { WarningCard } from "@/components/WarningCard";
import { SegmentedBar } from "@/components/SegmentedBar";
import { IconTile } from "@/components/bold/IconTile";
import { AccountCard } from "@/components/bold/settings/AccountCard";
import { ActionButton } from "@/components/bold/settings/ActionButton";
import { GroupRow, SettingsGroup } from "@/components/bold/settings/SettingsGroup";
import { readinessScore } from "@minerva/core";
import { colors } from "@minerva/ui-tokens";
import { useAccountSnapshot } from "@/hooks/useAccountSnapshot";

/** Security tab: account card, quantum readiness, then grouped security rows. */
export default function SecurityCenter() {
  const snapshot = useAccountSnapshot();
  const account = snapshot.account;
  const score = readinessScore(account.security);
  const hashLadder = snapshot.keyType === "hash-ladder";
  const keyName = hashLadder ? "hash-based" : "ML-DSA";
  const keyRotationDetail = snapshot.isMinervaDevnet
    ? snapshot.pqRotateStatus === "requesting"
      ? `Rotating ${keyName} key`
      : snapshot.walletStatus === "unlocked"
        ? `${hashLadder ? "Hash-based" : "ML-DSA"} key v${snapshot.pqProfile?.keyVersion ?? snapshot.walletPreview?.keyVersion ?? 1}${
            hashLadder && snapshot.hashLadderStatus ? ` · ${snapshot.hashLadderStatus.signaturesLeft.toLocaleString("en-US")} signatures left` : ""
          }`
        : `Unlock to manage ${keyName} key`
    : "Unavailable";

  return (
    <PageContainer>
      <PageHeader title="Security" eyebrow="05 / Security" />

      <View className="gap-5">
        <AccountCard
          label={account.label}
          kind={snapshot.isWatchOnly ? "watch" : hashLadder ? "hash-ladder" : "mldsa65"}
          backedUp={account.security.recovery === "active"}
        />

        <View className="bg-mv-panel rounded-xxl p-5 gap-3">
          <View className="flex-row items-center gap-3">
            <IconTile Icon={Gauge} tone="mint" />
            <Text variant="body-lg" weight="bold" className="flex-1">
              Quantum readiness
            </Text>
            <Badge label={account.security.mode} />
          </View>
          <Text className="font-display" weight="bold" style={{ fontSize: 44, lineHeight: 50, letterSpacing: -1 }}>
            {score}
            <Text className="font-display" weight="bold" muted style={{ fontSize: 22 }}>
              {" "}
              / 100
            </Text>
          </Text>
          <SegmentedBar
            height={10}
            segments={[
              { value: 60, color: colors.mint },
              { value: 25, color: colors.violet },
              { value: 15, color: colors.accent },
            ]}
          />
          <Text variant="caption" muted>
            The score comes from how your account checks each action, not from the address format.
          </Text>
          <View className="mt-1">
            <ActionButton label="Open readiness report" onPress={() => router.push("/readiness-report")} />
          </View>
        </View>

        {snapshot.status === "fallback" ? (
          <WarningCard
            severity="warning"
            title="Network state unavailable"
            detail={snapshot.error ?? "The wallet is showing locally stored account metadata."}
          />
        ) : null}
        {snapshot.walletStatus !== "unlocked" ? (
          <WarningCard severity="review" title="Wallet locked" detail="Unlock before exporting backups, rotating keys, or signing." />
        ) : null}

        <SettingsGroup title="Account key">
          <GroupRow
            Icon={ShieldCheck}
            tone="mint"
            label="Validation mode"
            detail={snapshot.isMinervaDevnet ? (hashLadder ? "Hash-based (MHL-1) signature" : "ML-DSA PQ signature") : "Hybrid signature"}
            onPress={() => router.push("/pq-details")}
          />
          <GroupRow Icon={KeyRound} tone="accent" label="Recovery" detail="Encrypted Recovery Kit" onPress={() => router.push("/recovery")} />
          <GroupRow Icon={RotateCw} tone="accent" label="Key rotation" detail={keyRotationDetail} onPress={() => router.push("/recovery")} />
          {hashLadder ? null : (
            <GroupRow
              Icon={Smartphone}
              tone="mint"
              label="Device keys"
              detail="Scoped ML-DSA keys for other devices"
              onPress={() => router.push("/devices")}
            />
          )}
        </SettingsGroup>

        <SettingsGroup title="Network">
          <GroupRow
            Icon={Network}
            tone="violet"
            label="Network verification"
            detail={`Chain ${snapshot.chainId}, system contracts`}
            onPress={() => router.push("/network-verification")}
          />
          <GroupRow Icon={Activity} tone="violet" label="Bridge readiness" detail="Not available in the wallet yet" onPress={() => router.push("/bridge")} />
        </SettingsGroup>

        <SettingsGroup title="Apps">
          <GroupRow Icon={AppWindow} tone="violet" label="Connected apps" detail="0 active sessions" onPress={() => router.push("/(tabs)/apps")} />
          <GroupRow
            Icon={AlertTriangle}
            tone="coral"
            label="Approval risk"
            detail="No live approvals indexed"
            onPress={() => router.push("/(tabs)/apps")}
          />
        </SettingsGroup>

        <SettingsGroup title="More">
          <GroupRow Icon={Code2} tone="raised" label="Developer mode" detail="Hidden by default" onPress={() => router.push("/developer-mode")} />
          <GroupRow Icon={Settings} tone="raised" label="Settings" detail="Network, security, reset wallet" onPress={() => router.push("/settings" as Href)} />
        </SettingsGroup>
      </View>
    </PageContainer>
  );
}
