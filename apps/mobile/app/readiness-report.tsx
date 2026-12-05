import { View } from "react-native";
import { router } from "expo-router";
import { PageContainer } from "@/components/PageContainer";
import { PageHeader } from "@/components/PageHeader";
import { Text } from "@/components/Text";
import { Card } from "@/components/Card";
import { Badge } from "@/components/Badge";
import { Row } from "@/components/Row";
import { Button } from "@/components/Button";
import { SegmentedBar } from "@/components/SegmentedBar";
import { shareReadinessReport } from "@/lib/externalActions";
import { readinessScore } from "@minerva/core";
import { colors } from "@minerva/ui-tokens";
import { useAccountSnapshot } from "@/hooks/useAccountSnapshot";
import { formatSignaturesLeft } from "@/lib/hashLadder";

/** Source: SWallet `Wallet analytics.png` + `Wallet analytics (transactions).png`
 *  adapted to security/quantum readiness. */
export default function ReadinessReport() {
  const snapshot = useAccountSnapshot();
  const account = snapshot.account;
  const score = readinessScore(account.security);
  const hashLadder = snapshot.keyType === "hash-ladder";
  const segments = [
    { value: score, color: colors.hero.green, label: "PQ coverage" },
    { value: Math.max(0, 100 - score), color: colors.warningStrong, label: "Needs attention" },
  ];

  return (
    <PageContainer>
      <PageHeader title="Readiness Report" showBack />

      <View className="gap-5">
        <View className="bg-mv-panel border border-mv-line-strong rounded-xl p-5">
          <View className="flex-row items-center justify-between">
            <Text variant="body" weight="semibold">
              Current state
            </Text>
            <Badge label={account.security.mode} />
          </View>
          <Text variant="page-title" weight="bold" className="mt-2">
            {score}/100
          </Text>
          <View className="mt-4">
            <SegmentedBar segments={segments} />
          </View>
          <View className="mt-3 gap-1">
            {segments.map((s) => (
              <View key={s.label} className="flex-row items-center gap-2">
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: s.color }} />
                <Text variant="caption" muted>
                  {s.label} · {s.value}%
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View className="gap-2">
          <Text variant="title" weight="semibold">
            Boundaries
          </Text>
          <Card>
            <Row
              label="Validation"
              value={hashLadder ? "MHL-1 hash-based signature" : "ML-DSA PQ signature"}
              detail={`Active on ${snapshot.chainName}`}
              showChevron={false}
            />
            {hashLadder ? <Row label="Key type" value="Hash-based (MHL-1)" showChevron={false} /> : null}
            {hashLadder ? (
              <Row
                label="Signatures left"
                value={formatSignaturesLeft(snapshot.hashLadderStatus)}
                detail="On this key. Rotate before it runs out."
                showChevron={false}
              />
            ) : null}
            <Row label="Recovery" value="Encrypted Recovery Kit" showChevron={false} />
            <Row label="Network" value={snapshot.chainName} showChevron={false} />
            <Row
              label="External dependencies"
              value="No ECDSA account control in wallet runtime"
              detail="Default Minerva Accounts require PQ authorization"
              showChevron={false}
              last
            />
          </Card>
        </View>

        <View className="gap-2">
          <Text variant="title" weight="semibold">
            Recommended actions
          </Text>
          <Card>
            <Row
              label="Export Recovery Kit"
              detail="Create an encrypted backup before storing significant MRV"
              onPress={() => router.push("/recovery")}
              last
            />
          </Card>
        </View>

        <View className="items-center">
          <Button variant="secondary" onPress={() => shareReadinessReport(account)}>
            Export report
          </Button>
        </View>
      </View>
    </PageContainer>
  );
}
