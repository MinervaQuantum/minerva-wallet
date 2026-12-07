import { useEffect, useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { LockKeyhole, LockOpen, Wallet } from "lucide-react-native";
import { PageContainer } from "@/components/PageContainer";
import { Text } from "@/components/Text";
import { Input } from "@/components/Input";
import { WarningCard } from "@/components/WarningCard";
import { AddressDisplay } from "@/components/AddressDisplay";
import { IconTile } from "@/components/bold/IconTile";
import { BrandTile } from "@/components/bold/settings/BrandTile";
import { StepHeader } from "@/components/bold/settings/StepHeader";
import { ActionButton } from "@/components/bold/settings/ActionButton";
import {
  getWalletBootStateForAnyChain,
  migrateLegacyWalletProfile,
  unlockWalletProfile,
  type MinervaWalletPreview,
} from "@/lib/pqDevWallet";
import { setSelectedChainId } from "@/lib/networkPreference";
import { configuredMinervaChainId } from "@/lib/runtimeConfig";

export default function UnlockWallet() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const [preview, setPreview] = useState<MinervaWalletPreview | undefined>();
  const [migrating, setMigrating] = useState(params.mode === "migrate");
  const [passcode, setPasscode] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    let active = true;
    getWalletBootStateForAnyChain(configuredMinervaChainId())
      .then((state) => {
        if (!active) return;
        if (state.status === "no-wallet") {
          router.replace("/onboarding/welcome");
          return;
        }
        if (state.status === "migrate-required") setMigrating(true);
        if ("preview" in state) {
          void setSelectedChainId(state.chainId as Parameters<typeof setSelectedChainId>[0]);
          setPreview(state.preview);
        }
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : "Could not read wallet profile.");
      });
    return () => {
      active = false;
    };
  }, []);

  const canSubmit = passcode.length >= 8 && (!migrating || passcode === confirm);

  const submit = async () => {
    setBusy(true);
    setError(undefined);
    try {
      if (migrating) {
        const state = await getWalletBootStateForAnyChain(configuredMinervaChainId());
        await migrateLegacyWalletProfile(passcode, state.chainId);
      } else {
        const state = await getWalletBootStateForAnyChain(configuredMinervaChainId());
        await unlockWalletProfile(passcode, state.chainId);
      }
      router.replace("/(tabs)/home");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not unlock Minerva Wallet.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageContainer>
      <StepHeader showBack />

      <View className="gap-5">
        <View className="items-center gap-4 pt-2">
          <BrandTile size={112} />
          <View className="items-center gap-2">
            <Text className="font-display text-center" weight="bold" style={{ fontSize: 30, lineHeight: 36, letterSpacing: -0.5 }}>
              {migrating ? "Secure your wallet" : "Welcome back"}
            </Text>
            <Text variant="body" muted className="text-center px-4">
              {migrating
                ? "Protect your existing Minerva Account with an encrypted profile on this device. Your address stays the same."
                : "Enter your passcode to sign and use recovery."}
            </Text>
          </View>
        </View>

        {preview ? (
          <View className="flex-row items-center gap-3 bg-mv-panel rounded-lg p-3">
            <IconTile Icon={Wallet} tone="violet" />
            <View className="flex-1 gap-0.5">
              <Text variant="caption" weight="bold" muted>
                Minerva Account
              </Text>
              <AddressDisplay address={preview.accountAddress} />
            </View>
          </View>
        ) : null}

        <Input
          label={migrating ? "New wallet passcode" : "Wallet passcode"}
          placeholder="At least 8 characters"
          secureTextEntry
          value={passcode}
          onChangeText={setPasscode}
          onSubmitEditing={() => {
            if (!migrating && canSubmit && !busy) void submit();
          }}
        />
        {migrating ? <Input label="Confirm passcode" placeholder="Repeat passcode" secureTextEntry value={confirm} onChangeText={setConfirm} /> : null}

        {passcode.length > 0 && passcode.length < 8 ? (
          <WarningCard severity="warning" title="Passcode too short" detail="Use at least 8 characters." />
        ) : null}
        {migrating && confirm.length > 0 && passcode !== confirm ? (
          <WarningCard severity="warning" title="Passcodes do not match" detail="Re-enter the same passcode." />
        ) : null}
        {error ? <WarningCard severity="critical" title="Unlock failed" detail={error} /> : null}

        <ActionButton
          label={busy ? "Working…" : migrating ? "Secure and continue" : "Unlock"}
          Icon={migrating ? LockKeyhole : LockOpen}
          onPress={submit}
          disabled={!canSubmit || busy}
        />
      </View>
    </PageContainer>
  );
}
