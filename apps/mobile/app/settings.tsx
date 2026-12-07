import { useCallback, useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { router, useFocusEffect, type Href } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  Activity,
  Bell,
  BookUser,
  Bug,
  Code2,
  Coins,
  Fingerprint,
  Globe,
  Info,
  KeyRound,
  LockKeyhole,
  Network,
  ShieldCheck,
  Smartphone,
  Timer,
  Trash2,
} from "lucide-react-native";
import { PageContainer } from "@/components/PageContainer";
import { PageHeader } from "@/components/PageHeader";
import { Text } from "@/components/Text";
import { Button } from "@/components/Button";
import { WarningCard } from "@/components/WarningCard";
import { Input } from "@/components/Input";
import { IconTile } from "@/components/bold/IconTile";
import { AccountCard } from "@/components/bold/settings/AccountCard";
import { ChoiceChips } from "@/components/bold/settings/ChoiceChips";
import { GroupRow, SettingsGroup } from "@/components/bold/settings/SettingsGroup";
import { useAccountSnapshot } from "@/hooks/useAccountSnapshot";
import { isDebugMode } from "@minerva/core";
import { colors } from "@minerva/ui-tokens";
import { lockWalletProfile, resetMinervaWallet } from "@/lib/pqDevWallet";
import { clearAccountsRegistry, listAccounts } from "@/lib/accounts";
import { onWalletChange } from "@/lib/walletEvents";
import { selectableChains } from "@/lib/networkPreference";
import { getWalletLockTimeoutMinutes, setWalletLockTimeoutMinutes } from "@/lib/walletLockSettings";

function readEnv(key: string): string | undefined {
  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
  return proc?.env?.[key];
}

const LOCK_OPTIONS = [1, 5, 15, 0].map((minutes) => ({ value: minutes, label: minutes === 0 ? "Manual" : `${minutes} min` }));

/** Real settings: every row reflects actual runtime config or performs a real action. No placeholder toggles. */
export default function Settings() {
  const snapshot = useAccountSnapshot();
  const [resetting, setResetting] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const [wipeArmed, setWipeArmed] = useState(false);
  const [wipePhrase, setWipePhrase] = useState("");
  const [lockTimeout, setLockTimeout] = useState(5);
  const [accountCount, setAccountCount] = useState<number | undefined>();

  const biometricRequired = readEnv("EXPO_PUBLIC_MINERVA_REQUIRE_BIOMETRIC") === "1";
  const hashLadder = snapshot.keyType === "hash-ladder";

  useEffect(() => {
    let active = true;
    getWalletLockTimeoutMinutes().then((minutes) => {
      if (active) setLockTimeout(minutes);
    });
    return () => {
      active = false;
    };
  }, []);

  const loadAccountCount = useCallback(() => {
    listAccounts()
      .then((accounts) => setAccountCount(accounts.length))
      .catch(() => setAccountCount(undefined));
  }, []);
  useFocusEffect(loadAccountCount);
  useEffect(() => onWalletChange(loadAccountCount), [loadAccountCount]);

  const updateLockTimeout = async (minutes: number) => {
    await setWalletLockTimeoutMinutes(minutes);
    setLockTimeout(minutes);
  };

  const performReset = async () => {
    setResetting(true);
    try {
      await resetMinervaWallet();
      await clearAccountsRegistry();
      const keys = await AsyncStorage.getAllKeys();
      const walletKeys = keys.filter((k) => k.startsWith("minerva.wallet."));
      if (walletKeys.length > 0) await AsyncStorage.multiRemove(walletKeys);
      setResetDone(true);
      router.replace("/onboarding/welcome");
    } finally {
      setResetting(false);
    }
  };

  const lockWallet = () => {
    lockWalletProfile(snapshot.chainId);
    snapshot.refresh();
    router.replace("/unlock");
  };

  const chains = selectableChains().filter((c) => c.launched);

  return (
    <PageContainer>
      <PageHeader title="Settings" showBack />

      <View className="gap-5">
        <AccountCard
          label={snapshot.account.label}
          kind={snapshot.isWatchOnly ? "watch" : hashLadder ? "hash-ladder" : "mldsa65"}
          backedUp={snapshot.account.security.recovery === "active"}
          trailing={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="All accounts"
              onPress={() => router.push("/(tabs)/accounts")}
              className="h-11 px-3 rounded-md bg-mv-raised items-center justify-center active:opacity-70"
            >
              <Text variant="body" weight="bold" style={{ color: colors.accent }}>
                {accountCount !== undefined ? `${accountCount} account${accountCount === 1 ? "" : "s"}` : "Accounts"}
              </Text>
            </Pressable>
          }
        />

        <SettingsGroup title="Security">
          <GroupRow
            Icon={KeyRound}
            tone="accent"
            label="Recovery Kit & key rotation"
            detail="Back up or rotate your account key"
            onPress={() => router.push("/recovery")}
          />
          <GroupRow
            Icon={ShieldCheck}
            tone="accent"
            label="Security Center"
            detail="Readiness, validation, modules"
            onPress={() => router.push("/(tabs)/security")}
          />
          <GroupRow Icon={LockKeyhole} tone="accent" label="Lock wallet" detail="End the unlock session now" onPress={lockWallet} />
          <View>
            <GroupRow Icon={Timer} tone="accent" label="Auto-lock" value={lockTimeout === 0 ? "Manual only" : `${lockTimeout} min`} />
            <ChoiceChips
              accessibilityLabel="Auto-lock timeout"
              options={LOCK_OPTIONS}
              selected={lockTimeout}
              onSelect={(minutes) => void updateLockTimeout(minutes)}
            />
          </View>
          <GroupRow Icon={Smartphone} tone="raised" label="Key storage" detail="Secure enclave (this device)" />
          <GroupRow Icon={Fingerprint} tone="raised" label="Biometric unlock" value={biometricRequired ? "Required" : "Off (env)"} />
          <GroupRow Icon={Bug} tone="raised" label="Debug mode" value={isDebugMode() ? "On" : "Off"} />
        </SettingsGroup>

        <SettingsGroup title="Network">
          <GroupRow Icon={Network} tone="violet" label="Active chain" value={snapshot.chainName} />
          <GroupRow Icon={Coins} tone="violet" label="Native gas" value={snapshot.nativeCurrencySymbol} />
          <View>
            <GroupRow Icon={Activity} tone="violet" label="Status" value={snapshot.status} />
            <ChoiceChips
              accessibilityLabel="Active chain"
              options={chains.map((c) => ({ value: c.chainId, label: c.name.replace("Minerva ", "") }))}
              selected={snapshot.chainId}
              disableSelected
              onSelect={(chainId) => snapshot.setChain(chainId)}
            />
            <Text variant="caption" muted className="pb-3">
              Switching changes every screen and is remembered. Add custom RPCs under Networks.
            </Text>
          </View>
          <GroupRow
            Icon={Globe}
            tone="violet"
            label="Networks"
            detail="Switch, add a custom RPC, mainnet status"
            onPress={() => router.push("/networks" as Href)}
          />
        </SettingsGroup>

        <SettingsGroup title="Wallet">
          <GroupRow Icon={Coins} tone="mint" label="Tokens" detail="Tracked tokens, add by address" onPress={() => router.push("/tokens" as Href)} />
          <GroupRow
            Icon={BookUser}
            tone="mint"
            label="Address book"
            detail="Saved contacts with poisoning checks"
            onPress={() => router.push("/address-book" as Href)}
          />
          <GroupRow
            Icon={Bell}
            tone="mint"
            label="Notifications"
            detail="Incoming transfers, confirmations, security alerts"
            onPress={() => router.push("/notification-settings" as Href)}
          />
        </SettingsGroup>

        <SettingsGroup title="More">
          <GroupRow
            Icon={Code2}
            tone="raised"
            label="Developer mode"
            detail="Account contract, RPC, debug export"
            onPress={() => router.push("/developer-mode")}
          />
          <GroupRow Icon={Info} tone="raised" label="About Minerva Wallet" detail="Version, stores, releases, privacy" onPress={() => router.push("/about")} />
        </SettingsGroup>

        {resetDone ? (
          <WarningCard
            severity="info"
            title="Wallet reset"
            detail="The key and local data on this device were deleted. Start onboarding to create a new account."
          />
        ) : (
          <SettingsGroup title="Danger zone">
            <View className="py-3 gap-3">
              <View className="flex-row items-start gap-3">
                <IconTile Icon={Trash2} tone="coral" size={36} />
                <View className="flex-1">
                  <Text variant="body-lg" weight="semibold">
                    Wipe wallet data
                  </Text>
                  <Text variant="caption" muted className="mt-0.5">
                    Deletes the account key, activity, address book and local wallet state on this device. This cannot be undone.
                  </Text>
                </View>
              </View>
              {wipeArmed ? (
                <View className="gap-3">
                  <Input label="Type WIPE to confirm" value={wipePhrase} onChangeText={setWipePhrase} autoCapitalize="characters" />
                  <View className="flex-row gap-3">
                    <Button
                      className="flex-1 px-4"
                      variant="secondary"
                      onPress={() => {
                        setWipeArmed(false);
                        setWipePhrase("");
                      }}
                      disabled={resetting}
                    >
                      Cancel
                    </Button>
                    <Button className="flex-1 px-4" variant="danger" onPress={performReset} disabled={resetting || wipePhrase !== "WIPE"}>
                      {resetting ? "Wiping…" : "Wipe"}
                    </Button>
                  </View>
                </View>
              ) : (
                <Button variant="danger" onPress={() => setWipeArmed(true)} disabled={resetting}>
                  Wipe wallet data
                </Button>
              )}
            </View>
          </SettingsGroup>
        )}

        <Text variant="caption" muted className="px-1.5">
          Without a Recovery Kit backup, a wipe cannot be undone.
        </Text>
      </View>
    </PageContainer>
  );
}
