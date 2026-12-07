import { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { ArrowLeft, type LucideIcon } from "lucide-react-native";
import { Text } from "./Text";
import { colors } from "@minerva/ui-tokens";

interface Props {
  title: string;
  /** Optional uppercase mono eyebrow above the title (Minerva Network mv-label pattern). */
  eyebrow?: string;
  showBack?: boolean;
  onBack?: () => void;
  trailing?: ReactNode;
  centerTitle?: boolean;
  /** Optional gold icon before the title. */
  Icon?: LucideIcon;
}

/** Bold direction: a rounded back tile and a bold display title. The eyebrow ("03 / TRANSFER")
 *  is kept in the API for callers but no longer drawn. */
export function PageHeader({ title, eyebrow: _eyebrow, showBack, onBack, trailing, centerTitle = false, Icon }: Props) {
  const handleBack = onBack ?? (() => router.back());
  return (
    <View className="mb-4">
      <View className="flex-row items-center min-h-row-comfy">
        {showBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={handleBack}
            className="w-11 h-11 rounded-md bg-mv-panel items-center justify-center mr-3 active:bg-mv-raised"
          >
            <ArrowLeft size={20} color={colors.text} strokeWidth={2.4} />
          </Pressable>
        ) : null}
        <View className={`flex-1 ${centerTitle ? "items-center" : ""}`}>
          <View className="flex-row items-center gap-2">
            {Icon ? <Icon size={showBack ? 20 : 26} color={colors.accent} strokeWidth={2.4} /> : null}
            <Text variant={showBack ? "title" : "page-title"} weight="bold">
              {title}
            </Text>
          </View>
        </View>
        {trailing}
      </View>
    </View>
  );
}
