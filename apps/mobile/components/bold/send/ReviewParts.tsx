import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { ArrowDownLeft, ArrowUpRight, ChevronDown, ChevronUp, CircleCheck, Square, SquareCheck, type LucideIcon } from "lucide-react-native";
import { colors } from "@minerva/ui-tokens";
import { Text } from "@/components/Text";
import { TokenLogo } from "@/components/bold/TokenLogo";

/** The top of the review: big logo, the amount (or action) in display type, and a line under it. */
export function ReviewHero({ logo, headline, large, lines, badge }: { logo: string; headline: string; large: boolean; lines: string[]; badge?: ReactNode }) {
  return (
    <View className="items-center pt-2 gap-1.5">
      <TokenLogo token={logo} chain="minerva" size={64} />
      <Text
        numberOfLines={large ? 1 : 3}
        adjustsFontSizeToFit={large}
        className="font-display text-center mt-2"
        style={{ color: colors.text, fontSize: large ? 40 : 26, lineHeight: large ? 48 : 32, letterSpacing: large ? -1 : -0.4, fontWeight: "700" }}
      >
        {headline}
      </Text>
      {lines.map((line) => (
        <Text key={line} variant="body" muted className="text-center">
          {line}
        </Text>
      ))}
      {badge ? <View className="mt-1">{badge}</View> : null}
    </View>
  );
}

export interface ChangeItem {
  key: string;
  direction: "out" | "in";
  caption: string;
  amount: string;
  logo: string;
}

/** "What will change": coins leaving in coral, coins arriving in mint, each with its logo. */
export function ChangeList({ items, footer }: { items: ChangeItem[]; footer?: ReactNode }) {
  return (
    <View className="bg-mv-panel rounded-lg px-3.5 py-1">
      {items.map((item, i) => {
        const out = item.direction === "out";
        const Arrow = out ? ArrowUpRight : ArrowDownLeft;
        const tint = out ? colors.coral : colors.mint;
        return (
          <View
            key={item.key}
            className="flex-row items-center gap-3 py-3"
            style={i < items.length - 1 || footer ? { borderBottomWidth: 1, borderBottomColor: colors.line } : undefined}
          >
            <TokenLogo token={item.logo} chain="minerva" size={36} />
            <View className="flex-1 flex-row items-center gap-1">
              <Arrow size={14} color={tint} strokeWidth={2.6} />
              <Text variant="body" muted>
                {item.caption}
              </Text>
            </View>
            <Text variant="body-lg" weight="bold" numberOfLines={2} className="text-right max-w-[60%]" style={{ color: tint, fontSize: 17 }}>
              {item.amount}
            </Text>
          </View>
        );
      })}
      {footer}
    </View>
  );
}

/** A soft mint card shown only when every check came back clean. */
export function ChecksPassed({ text }: { text: string }) {
  return (
    <View className="flex-row items-center gap-3 rounded-lg p-3.5" style={{ backgroundColor: "rgba(126,226,184,0.10)" }}>
      <View className="w-[34px] h-[34px] rounded-[12px] items-center justify-center" style={{ backgroundColor: colors.mint }}>
        <CircleCheck size={18} color={colors.background} strokeWidth={2.6} />
      </View>
      <Text variant="body" className="flex-1">
        <Text variant="body" weight="bold">
          Checks passed.{" "}
        </Text>
        {text}
      </Text>
    </View>
  );
}

/** The "I checked the recipient" tick box for critical risks. */
export function AcknowledgeBox({ checked, onToggle, label }: { checked: boolean; onToggle: () => void; label: string }) {
  const Icon = checked ? SquareCheck : Square;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={onToggle}
      className="flex-row items-center gap-3 rounded-lg p-3.5 min-h-[52px]"
      style={{ backgroundColor: checked ? "rgba(242,193,78,0.14)" : colors.panel, borderWidth: 2, borderColor: checked ? colors.accent : "transparent" }}
    >
      <Icon size={22} color={checked ? colors.accent : colors.textMuted} strokeWidth={2.4} />
      <Text variant="body" weight="semibold" className="flex-1">
        {label}
      </Text>
    </Pressable>
  );
}

/** A collapsed section that opens on tap; used for the technical details. */
export function Fold({ title, Icon, open, onToggle, children }: { title: string; Icon: LucideIcon; open: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <View className="bg-mv-panel rounded-lg overflow-hidden">
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={onToggle}
        className="flex-row items-center gap-3 px-3.5 min-h-[52px] active:bg-mv-raised"
      >
        <Icon size={18} color={colors.textMuted} strokeWidth={2.2} />
        <Text variant="body" weight="bold" className="flex-1">
          {title}
        </Text>
        {open ? <ChevronUp size={18} color={colors.textMuted} strokeWidth={2.4} /> : <ChevronDown size={18} color={colors.textMuted} strokeWidth={2.4} />}
      </Pressable>
      {open ? <View className="px-3.5 pb-1">{children}</View> : null}
    </View>
  );
}

/** Slow / normal / fast / custom as one segmented control; the chosen one is gold. */
export function FeeChoices<T extends string>({ options, selected, onSelect }: { options: { key: T; label: string; sub: string }[]; selected: T; onSelect: (key: T) => void }) {
  return (
    <View className="flex-row gap-1.5">
      {options.map((option) => {
        const active = option.key === selected;
        return (
          <Pressable
            key={option.key}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(option.key)}
            className={`flex-1 rounded-md px-1.5 py-2 items-center min-h-[52px] justify-center ${active ? "bg-mv-accent" : "bg-mv-raised active:bg-mv-black"}`}
          >
            <Text variant="body" weight="bold" style={{ color: active ? colors.accentInk : colors.text }}>
              {option.label}
            </Text>
            <Text variant="caption" numberOfLines={1} style={{ color: active ? colors.accentInk : colors.textMuted }}>
              {option.sub}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
