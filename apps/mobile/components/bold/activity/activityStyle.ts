import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Repeat, ShieldCheck, type LucideIcon } from "lucide-react-native";
import { colors, type BadgeColor } from "@minerva/ui-tokens";
import type { ActivityItem } from "@/lib/runtimeTypes";
import type { WalletActivityItem } from "@/lib/walletActivity";
import type { TileTone } from "@/components/bold/IconTile";

/** Any entry of the activity feed: recorded wallet activity or a plain runtime item. */
export type AnyActivity = ActivityItem & Partial<Omit<WalletActivityItem, keyof ActivityItem>>;

export const activityIcon: Record<ActivityItem["type"], LucideIcon> = {
  send: ArrowUpRight,
  receive: ArrowDownLeft,
  swap: ArrowLeftRight,
  bridge: Repeat,
  security: ShieldCheck,
};

/** received mint, sent coral, bridge gold, security violet. */
export const activityTone: Record<ActivityItem["type"], TileTone> = {
  send: "coral",
  receive: "mint",
  swap: "raised",
  bridge: "accent",
  security: "violet",
};

export function shortAddress(value?: string): string | undefined {
  if (!value) return undefined;
  return value.length > 14 ? `${value.slice(0, 6)}…${value.slice(-4)}` : value;
}

function isIncoming(item: AnyActivity): boolean {
  if (item.type === "receive") return true;
  if (item.type === "bridge") return item.direction === "received";
  return false;
}

/** Signed amount and its colour: incoming mint with "+", outgoing in bone with "−". */
export function activityAmount(item: AnyActivity): { text: string; color: string } | undefined {
  if (!item.amountLabel || item.type === "security") return undefined;
  if (item.status === "failed") return { text: item.amountLabel, color: colors.textMuted };
  if (isIncoming(item)) return { text: `+${item.amountLabel}`, color: colors.mint };
  if (item.type === "send" || item.type === "bridge") return { text: `−${item.amountLabel}`, color: colors.text };
  return { text: item.amountLabel, color: colors.text };
}

function occurredAtMs(item: AnyActivity): number | undefined {
  if (!item.occurredAt) return undefined;
  const time = Date.parse(item.occurredAt);
  return Number.isFinite(time) ? time : undefined;
}

export function clockTime(item: AnyActivity): string {
  const time = occurredAtMs(item);
  if (time === undefined) return item.timestamp;
  return new Date(time).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

/** Full date and time for the detail screen; falls back to the relative label. */
export function fullTime(item: AnyActivity): string {
  const time = occurredAtMs(item);
  if (time === undefined) return item.timestamp;
  return new Date(time).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** One line under the title: counterparty when we know it, else the item's own detail, then the time. */
export function activitySubline(item: AnyActivity): string {
  let lead = item.detail;
  if (item.status === "failed") lead = "Failed";
  else if (item.direction === "received" && item.from) lead = `from ${shortAddress(item.from)}`;
  else if (item.direction === "sent" && item.to) lead = `to ${shortAddress(item.to)}`;
  return `${lead} · ${clockTime(item)}`;
}

function startOfDay(time: number): number {
  const d = new Date(time);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function dayLabel(time: number, now: number): string {
  const day = startOfDay(time);
  const today = startOfDay(now);
  if (day === today) return "TODAY";
  if (day === startOfDay(today - 12 * 3600 * 1000)) return "YESTERDAY";
  const sameYear = new Date(time).getFullYear() === new Date(now).getFullYear();
  return new Date(time)
    .toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }) })
    .toUpperCase();
}

export interface ActivityGroup<T> {
  key: string;
  label: string;
  items: T[];
}

/** Groups items by day in feed order. Items without a timestamp go to "EARLIER". */
export function groupByDay<T extends AnyActivity>(items: readonly T[], now = Date.now()): ActivityGroup<T>[] {
  const groups: ActivityGroup<T>[] = [];
  const byKey = new Map<string, ActivityGroup<T>>();
  for (const item of items) {
    const time = occurredAtMs(item);
    const key = time === undefined ? "earlier" : String(startOfDay(time));
    let group = byKey.get(key);
    if (!group) {
      group = { key, label: time === undefined ? "EARLIER" : dayLabel(time, now), items: [] };
      byKey.set(key, group);
      groups.push(group);
    }
    group.items.push(item);
  }
  return groups;
}

export function statusBadge(item: AnyActivity): { label: string; color: BadgeColor } | undefined {
  switch (item.status) {
    case "pending":
      return { label: "Pending", color: "review" };
    case "failed":
      return { label: "Failed", color: "warning" };
    case "success":
      return { label: "Confirmed", color: "positive" };
    default:
      return undefined;
  }
}
