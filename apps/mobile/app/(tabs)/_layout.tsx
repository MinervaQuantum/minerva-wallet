import { View } from "react-native";
import { Tabs } from "expo-router";
import { Home, Activity, Wallet, AppWindow, HandCoins, Shield, type LucideIcon } from "lucide-react-native";
import { tabBar, typography } from "@minerva/ui-tokens";

interface PillIconProps {
  Icon: LucideIcon;
  focused: boolean;
}

/** Source: Minerva Network — bone pill behind active icon (inverts the website's
 *  selection-bg pattern: bone fill, black icon). Inactive = mv-mist outline icon. */
function PillIcon({ Icon, focused }: PillIconProps) {
  if (!focused) {
    return <Icon size={tabBar.iconSize} color={tabBar.inactiveIconColor} />;
  }
  return (
    <View
      style={{
        width: tabBar.pillWidth,
        height: tabBar.pillHeight,
        borderRadius: tabBar.pillRadius,
        backgroundColor: tabBar.activeBackground,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Icon size={tabBar.iconSize} color={tabBar.activeIconColor} />
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: true,
        tabBarActiveTintColor: tabBar.activeLabelColor,
        tabBarInactiveTintColor: tabBar.inactiveLabelColor,
        // Floating rounded bar over the content (screens leave pb-32 for it).
        tabBarStyle: {
          position: "absolute",
          left: 0,
          right: 0,
          bottom: tabBar.floatBottom,
          marginHorizontal: tabBar.floatInset,
          borderRadius: tabBar.radius,
          borderTopWidth: 0,
          backgroundColor: tabBar.background,
          height: tabBar.height,
          paddingTop: 8,
          paddingBottom: 8,
          elevation: 0,
        },
        tabBarItemStyle: { gap: 2 },
        tabBarLabelStyle: {
          fontSize: tabBar.labelSize,
          fontFamily: typography.fontFamily.body,
          fontWeight: "700",
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: "Home",
          tabBarIcon: ({ focused }) => <PillIcon Icon={Home} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="activity"
        options={{
          title: "Activity",
          tabBarIcon: ({ focused }) => <PillIcon Icon={Activity} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="accounts"
        options={{
          title: "Accounts",
          tabBarIcon: ({ focused }) => <PillIcon Icon={Wallet} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="apps"
        options={{
          title: "Apps",
          tabBarIcon: ({ focused }) => <PillIcon Icon={AppWindow} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="earn"
        options={{
          title: "Earn",
          tabBarIcon: ({ focused }) => <PillIcon Icon={HandCoins} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="security"
        options={{
          title: "Security",
          tabBarIcon: ({ focused }) => <PillIcon Icon={Shield} focused={focused} />,
        }}
      />
    </Tabs>
  );
}
