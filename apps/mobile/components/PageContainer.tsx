import { ReactNode } from "react";
import { ScrollView, View, type ScrollViewProps } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface Props {
  children: ReactNode;
  scrollable?: boolean;
  /** Pull-to-refresh for scrollable pages. */
  refreshControl?: ScrollViewProps["refreshControl"];
}

export function PageContainer({ children, scrollable = true, refreshControl }: Props) {
  if (!scrollable) {
    return (
      <SafeAreaView className="flex-1 bg-mv-black">
        <View className="flex-1 px-page">{children}</View>
      </SafeAreaView>
    );
  }
  return (
    <SafeAreaView className="flex-1 bg-mv-black">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-page pb-32"
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}
