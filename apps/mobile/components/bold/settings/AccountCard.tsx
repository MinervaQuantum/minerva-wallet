import type { ReactNode } from "react";
import { View } from "react-native";
import { Eye, KeyRound, ShieldCheck, Star } from "lucide-react-native";
import { colors } from "@minerva/ui-tokens";
import { Text } from "@/components/Text";

export type AccountAvatarKind = "mldsa65" | "hash-ladder" | "watch";

/** Account avatar: violet star for ML-DSA, mint key for hash-based, a neutral eye for watch-only. */
export function AccountAvatar({ kind, size = 48 }: { kind: AccountAvatarKind; size?: number }) {
  const bg = kind === "watch" ? colors.raised : kind === "hash-ladder" ? colors.mint : colors.violet;
  const fg = kind === "watch" ? colors.textMuted : colors.background;
  const Icon = kind === "watch" ? Eye : kind === "hash-ladder" ? KeyRound : Star;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 3, backgroundColor: bg, alignItems: "center", justifyContent: "center" }}>
      <Icon size={size * 0.52} color={fg} strokeWidth={2.3} />
    </View>
  );
}

/** The account summary at the top of Settings and Security: avatar, name and a status line. */
export function AccountCard({
  label,
  kind,
  backedUp,
  trailing,
}: {
  label: string;
  kind: AccountAvatarKind;
  backedUp: boolean;
  trailing?: ReactNode;
}) {
  return (
    <View className="flex-row items-center gap-3 bg-mv-panel rounded-xl p-3">
      <AccountAvatar kind={kind} />
      <View className="flex-1 gap-0.5">
        <Text variant="body-lg" weight="bold" numberOfLines={1}>
          {label}
        </Text>
        {kind === "watch" ? (
          <View className="flex-row items-center gap-1.5">
            <Eye size={12} color={colors.textMuted} strokeWidth={2.6} />
            <Text variant="caption" weight="semibold" muted>
              Watch-only · cannot sign
            </Text>
          </View>
        ) : (
          <View className="flex-row items-center gap-1.5 flex-wrap">
            <ShieldCheck size={12} color={colors.mint} strokeWidth={2.6} />
            <Text variant="caption" weight="semibold" style={{ color: colors.mint }}>
              {kind === "hash-ladder" ? "Quantum-safe · hash-based" : "Quantum-safe"}
            </Text>
            <Text variant="caption" weight="semibold" style={{ color: backedUp ? colors.mint : colors.accent }}>
              {backedUp ? "· Backed up" : "· Not backed up"}
            </Text>
          </View>
        )}
      </View>
      {trailing}
    </View>
  );
}
