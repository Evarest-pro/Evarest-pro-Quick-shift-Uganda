import { NativeTabs } from "expo-router/native-tabs";

import { usePlatformTabsOptions } from "@/components/native/tabsOptions";
import { tabsFor } from "@/lib/tabs";
import { useThemeColors } from "@/lib/theme";
import { useWorkspace } from "@/lib/workspace";

export default function TabsLayout() {
  const { role } = useWorkspace();
  const c = useThemeColors();
  const platform = usePlatformTabsOptions();
  return (
    <NativeTabs {...platform} tintColor={c.primary} indicatorColor={c.secondary} labelVisibilityMode="labeled">
      {tabsFor(role).map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name}>
          <NativeTabs.Trigger.Icon sf={tab.sf} md={tab.md} />
          <NativeTabs.Trigger.Label>{tab.title}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
