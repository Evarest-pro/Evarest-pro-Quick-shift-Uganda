import { Tabs } from "expo-router/js-tabs";
import { SymbolView } from "expo-symbols";

import { FloatingTabBar } from "@/components/floating-tab-bar";
import { tabsFor } from "@/lib/tabs";
import { useThemeColors } from "@/lib/theme";
import { useWorkspace } from "@/lib/workspace";

export default function TabsLayout() {
  const { role } = useWorkspace();
  const c = useThemeColors();
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: c.primary }} tabBar={(props) => <FloatingTabBar {...props} />}>
      {tabsFor(role).map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{ title: tab.title, tabBarIcon: ({ color, size }) => <SymbolView name={{ web: tab.md }} tintColor={color} size={size} /> }}
        />
      ))}
    </Tabs>
  );
}
