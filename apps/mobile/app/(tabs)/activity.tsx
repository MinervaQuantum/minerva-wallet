import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { ArrowDownLeft, ArrowUpRight, LayoutGrid, Repeat, ShieldCheck, History, type LucideIcon } from "lucide-react-native";
import { PageHeader } from "@/components/PageHeader";
import { Text } from "@/components/Text";
import { WarningCard } from "@/components/WarningCard";
import { IconTile } from "@/components/bold/IconTile";
import { ActivityRow, DayHeading, FilterChip, PendingActivityCard } from "@/components/bold/activity/ActivityRow";
import { groupByDay, type AnyActivity } from "@/components/bold/activity/activityStyle";
import type { ActivityItem } from "@/lib/runtimeTypes";
import { colors, spacing } from "@minerva/ui-tokens";
import { useAccountSnapshot } from "@/hooks/useAccountSnapshot";

type Filter = "All" | "Sent" | "Received" | "Bridge" | "Security";

const FILTERS: { key: Filter; Icon: LucideIcon; type?: ActivityItem["type"]; empty: string }[] = [
  {
    key: "All",
    Icon: LayoutGrid,
    empty: "Your activity shows up here after you send, receive, sign, connect apps or change account security.",
  },
  { key: "Sent", Icon: ArrowUpRight, type: "send", empty: "Nothing sent yet." },
  { key: "Received", Icon: ArrowDownLeft, type: "receive", empty: "Nothing received yet." },
  { key: "Bridge", Icon: Repeat, type: "bridge", empty: "No bridge transfers yet." },
  { key: "Security", Icon: ShieldCheck, type: "security", empty: "No security events yet." },
];

const openDetail = (id: string) => router.push({ pathname: "/activity-detail", params: { id } });

/** Activity in the bold direction: icon filter chips, pending first, then entries grouped by day. */
export default function Activity() {
  const [filter, setFilter] = useState<Filter>("All");
  const snapshot = useAccountSnapshot();
  const loading = snapshot.status === "loading";

  // Pull to refresh: spin until the reload the pull started has finished.
  const [pulling, setPulling] = useState(false);
  const sawLoading = useRef(false);
  useEffect(() => {
    if (!pulling) return;
    if (loading) sawLoading.current = true;
    else if (sawLoading.current) setPulling(false);
  }, [pulling, loading]);
  useEffect(() => {
    if (!pulling) return;
    const handle = setTimeout(() => setPulling(false), 15000);
    return () => clearTimeout(handle);
  }, [pulling]);
  const onRefresh = () => {
    sawLoading.current = false;
    setPulling(true);
    snapshot.refresh();
  };

  const active = FILTERS.find((f) => f.key === filter) ?? FILTERS[0];
  const items = (snapshot.activity as AnyActivity[]).filter((i) => (active.type ? i.type === active.type : true));
  const pending = items.filter((i) => i.status === "pending");
  const settled = items.filter((i) => i.status !== "pending");
  const groups = groupByDay(settled);

  return (
    <SafeAreaView className="flex-1 bg-mv-black">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-page pb-32"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={pulling} onRefresh={onRefresh} tintColor={colors.accent} colors={[colors.accent]} />}
      >
        <PageHeader title="Activity" />

        <View className="gap-3">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-1.5" className="-mx-page" contentContainerStyle={{ paddingHorizontal: spacing.pageMarginX }}>
            {FILTERS.map((f) => (
              <FilterChip key={f.key} Icon={f.Icon} label={f.key} selected={filter === f.key} onPress={() => setFilter(f.key)} />
            ))}
          </ScrollView>

          {loading && items.length === 0 ? (
            <View className="bg-mv-panel rounded-lg items-center py-8 gap-3">
              <ActivityIndicator color={colors.accent} />
              <Text variant="caption" muted>
                Loading activity…
              </Text>
            </View>
          ) : null}

          {snapshot.status === "fallback" ? (
            <WarningCard severity="warning" title="Couldn't load activity" detail={snapshot.error ?? "Check your network, then pull down to refresh."} />
          ) : null}

          {items.length === 0 && !loading && snapshot.status !== "fallback" ? (
            <View className="bg-mv-panel rounded-lg p-4 flex-row items-center gap-3">
              <IconTile Icon={History} tone="raised" />
              <Text variant="body" muted className="flex-1">
                {active.empty}
              </Text>
            </View>
          ) : null}

          {pending.length > 0 ? (
            <View className="gap-2 mt-1">
              {pending.map((i) => (
                <PendingActivityCard key={i.id} item={i} onPress={() => openDetail(i.id)} />
              ))}
            </View>
          ) : null}

          {groups.map((group) => (
            <View key={group.key} className="gap-0.5">
              <DayHeading label={group.label} />
              {group.items.map((i) => (
                <ActivityRow key={i.id} item={i} onPress={() => openDetail(i.id)} />
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
