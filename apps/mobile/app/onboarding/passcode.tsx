import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { PageContainer } from "@/components/PageContainer";
import { Text } from "@/components/Text";
import { Input } from "@/components/Input";
import { WarningCard } from "@/components/WarningCard";
import { KeyTypePicker } from "@/components/KeyTypePicker";
import { StepHeader } from "@/components/bold/settings/StepHeader";
import { ActionButton } from "@/components/bold/settings/ActionButton";
import { useHashLadderAvailability } from "@/hooks/useHashLadderAvailability";
import { HASH_LADDER_NETWORK_REFUSAL } from "@/lib/hashLadder";
import { createEncryptedWalletProfile, type MinervaKeyType } from "@/lib/pqDevWallet";
import { configuredMinervaChainId } from "@/lib/runtimeConfig";

export default function CreatePasscode() {
  const [passcode, setPasscode] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [keyType, setKeyType] = useState<MinervaKeyType>("mldsa65");
  const chainId = configuredMinervaChainId();
  const hashLadder = useHashLadderAvailability(chainId);

  const canCreate = passcode.length >= 8 && passcode === confirm && !busy && (keyType !== "hash-ladder" || hashLadder.active);

  const createWallet = async () => {
    setBusy(true);
    setError(undefined);
    try {
      if (keyType === "hash-ladder" && !hashLadder.active) throw new Error(HASH_LADDER_NETWORK_REFUSAL);
      // Let the busy state render before the hash-based key generation blocks the JS thread.
      if (keyType === "hash-ladder") await new Promise((resolve) => setTimeout(resolve, 50));
      await createEncryptedWalletProfile(passcode, chainId, keyType);
      router.replace("/onboarding/generating");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create Minerva Account.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageContainer>
      <StepHeader showBack step={1} total={3} title="Choose your key" intro="Both keys are quantum-safe. You can add the other kind later as a second account." />

      <View className="gap-5">
        <KeyTypePicker value={keyType} onChange={setKeyType} availability={hashLadder} disabled={busy} showLabel={false} />
        {keyType === "hash-ladder" ? (
          <WarningCard
            severity="info"
            title="A fresh hash-based key"
            detail="A new MHL-1 key and Minerva Account address are generated and encrypted with your wallet passcode. Key generation takes a few seconds. A pending transaction from this account cannot be replaced or cancelled: wait for it to confirm."
          />
        ) : null}

        <View className="gap-3">
          <View className="gap-1 px-1">
            <Text variant="title" weight="bold">
              Set a passcode
            </Text>
            <Text variant="caption" muted>
              {keyType === "hash-ladder"
                ? "It encrypts your hash-based (MHL-1) key on this device. Minerva Wallet cannot recover it for you."
                : "It encrypts your ML-DSA key on this device. Minerva Wallet cannot recover it for you."}
            </Text>
          </View>
          <Input label="Wallet passcode" placeholder="At least 8 characters" secureTextEntry value={passcode} onChangeText={setPasscode} />
          <Input label="Confirm passcode" placeholder="Repeat passcode" secureTextEntry value={confirm} onChangeText={setConfirm} />
        </View>

        {passcode.length > 0 && passcode.length < 8 ? (
          <WarningCard severity="warning" title="Passcode too short" detail="Use at least 8 characters." />
        ) : null}
        {confirm.length > 0 && passcode !== confirm ? (
          <WarningCard severity="warning" title="Passcodes do not match" detail="Re-enter the same passcode." />
        ) : null}

        {error ? <WarningCard severity="critical" title="Account creation failed" detail={error} /> : null}

        <ActionButton
          label={busy ? (keyType === "hash-ladder" ? "Generating hash-based key…" : "Creating…") : "Create Minerva Account"}
          onPress={createWallet}
          disabled={!canCreate}
        />
      </View>
    </PageContainer>
  );
}
