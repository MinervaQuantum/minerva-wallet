import { useCallback, useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { router, useFocusEffect, type Href } from "expo-router";
import { Check, Plus } from "lucide-react-native";
import type { Hex } from "@minerva/core";
import { PageContainer } from "@/components/PageContainer";
import { PageHeader } from "@/components/PageHeader";
import { Text } from "@/components/Text";
import { Badge } from "@/components/Badge";
import { WarningCard } from "@/components/WarningCard";
import { AccountAvatar } from "@/components/bold/settings/AccountCard";
import { ActionButton } from "@/components/bold/settings/ActionButton";
import { useAccountSnapshot } from "@/hooks/useAccountSnapshot";
import { accountAddress, accountKeyType, listAccounts, setActiveAccount, type WalletAccountRecord } from "@/lib/accounts";
import type { MinervaKeyType } from "@/lib/pqDevWallet";
import { onWalletChange } from "@/lib/walletEvents";
import { colors } from "@minerva/ui-tokens";

interface Row extends WalletAccountRecord {
  resolvedAddress?: Hex;
  keyType?: MinervaKeyType;
}

/** Every account in the keyring: ML-DSA and hash-based accounts in their own slots, plus watch-only addresses. */
export default function Accounts() {
  const snapshot = useAccountSnapshot();
  const [rows, setRows] = useState<Row[]>([]);
  const [showHidden, setShowHidden] = useState(false);
  const [switching, setSwitching] = useState<string | undefined>();
  const [error, setError] = useState<string | undefined>();

  const load = useCallback(async () => {
    const accounts = await listAccounts({ includeHidden: true });
    const resolved = await Promise.all(
      accounts.map(async (a) => ({
        ...a,
        resolvedAddress: await accountAddress(a),
        keyType: await accountKeyType(a).catch(() => undefined),
      })),
    );
    setRows(resolved);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );
  useEffect(() => onWalletChange(() => void load()), [load]);

  const activeId = snapshot.activeAccount?.id;
  const visible = rows.filter((r) => showHidden || !r.hidden);
  const hiddenCount = rows.filter((r) => r.hidden).length;

  const switchTo = async (id: string) => {
    if (id === activeId) return;
    setSwitching(id);
    setError(undefined);
    try {
      await setActiveAccount(id, snapshot.chainId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not switch account");
    } finally {
      setSwitching(undefined);
    }
  };

  return (
    <PageContainer>
      <PageHeader title="Accounts" />

      <View className="gap-5">
        <Text variant="body" muted>
          All accounts share one passcode. Each key-backed account has its own key and address. Watch-only accounts show
          balances and activity but cannot sign.
        </Text>

        {error ? <WarningCard severity="review" title="Account switch failed" detail={error} /> : null}

        <View className="gap-2.5">
          {visible.map((row) => {
            const active = row.id === activeId;
            const address = row.resolvedAddress;
            const kind = row.kind === "watch" ? "watch" : row.keyType === "hash-ladder" ? "hash-ladder" : "mldsa65";
            return (
              <Pressable
                key={row.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={active ? `${row.label}, active account` : `Switch to ${row.label}`}
                onPress={() => switchTo(row.id)}
                disabled={switching !== undefined}
                className={`bg-mv-panel rounded-lg p-3 border-2 ${active ? "border-mv-accent" : "border-transparent active:bg-mv-raised"}`}
              >
                <View className="flex-row items-center gap-3">
                  <View>
                    <AccountAvatar kind={kind} size={46} />
                    {active ? (
                      <View
                        className="absolute items-center justify-center rounded-pill"
                        style={{ right: -4, bottom: -4, width: 20, height: 20, backgroundColor: colors.accent, borderWidth: 2, borderColor: colors.panel }}
                      >
                        <Check size={11} color={colors.accentInk} strokeWidth={3.4} />
                      </View>
                    ) : null}
                  </View>
                  <View className="flex-1 gap-0.5">
                    <Text variant="body-lg" weight="bold" numberOfLines={1}>
                      {row.label}
                    </Text>
                    <Text variant="caption" muted>
                      {address ? `${address.slice(0, 8)}…${address.slice(-6)}` : "Address unavailable"}
                    </Text>
                    {active ? (
                      <Text variant="caption" weight="bold" style={{ color: colors.accent }}>
                        {snapshot.status === "loading" ? "Loading balance…" : `${snapshot.balanceLabel} · ${snapshot.chainName}`}
                      </Text>
                    ) : null}
                    {row.kind === "watch" || row.hidden || kind === "hash-ladder" ? (
                      <View className="flex-row flex-wrap gap-1.5 mt-1">
                        {kind === "hash-ladder" ? <Badge label="Hash-based" color="positive" /> : null}
                        {row.kind === "watch" ? <Badge label="Watch-only" /> : null}
                        {row.hidden ? <Badge label="Hidden" /> : null}
                      </View>
                    ) : null}
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Manage ${row.label}`}
                    onPress={() => router.push({ pathname: "/account-detail", params: { id: row.id } } as Href)}
                    className="h-11 px-3.5 rounded-md bg-mv-raised items-center justify-center active:opacity-70"
                  >
                    <Text variant="body" weight="bold">
                      {switching === row.id ? "…" : "Manage"}
                    </Text>
                  </Pressable>
                </View>
              </Pressable>
            );
          })}
        </View>

        {rows.length === 0 ? (
          <WarningCard severity="info" title="No accounts yet" detail="Create a wallet from onboarding, then add more accounts here." />
        ) : null}

        <View className="gap-2.5">
          <ActionButton label="Add account" Icon={Plus} onPress={() => router.push("/add-account" as Href)} />
          {hiddenCount > 0 ? (
            <ActionButton
              variant="secondary"
              label={showHidden ? "Hide hidden accounts" : `Show hidden (${hiddenCount})`}
              onPress={() => setShowHidden((v) => !v)}
            />
          ) : null}
        </View>
      </View>
    </PageContainer>
  );
}
