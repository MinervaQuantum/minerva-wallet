import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { PageContainer } from "@/components/PageContainer";
import { Input } from "@/components/Input";
import { StepHeader } from "@/components/bold/settings/StepHeader";
import { ActionButton } from "@/components/bold/settings/ActionButton";

export default function AccountLabel() {
  const [name, setName] = useState("Minerva Account");
  return (
    <PageContainer scrollable={false}>
      <StepHeader showBack title="Name your account" intro="Optional. A label helps you spot this account in the app. Your address does not change." />

      <View className="gap-5 flex-1">
        <Input label="Account name" placeholder="Minerva Account" value={name} onChangeText={setName} maxLength={32} />

        <View className="flex-1" />

        <View className="pb-6">
          <ActionButton label="Continue" onPress={() => router.push("/onboarding/generating")} />
        </View>
      </View>
    </PageContainer>
  );
}
