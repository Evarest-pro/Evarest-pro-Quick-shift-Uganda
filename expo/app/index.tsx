import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { space, useAppColorScheme } from "@/lib/theme";

export default function OpeningScreen() {
  const insets = useSafeAreaInsets();
  const scheme = useAppColorScheme();
  return (
    <View
      className="flex-1 justify-between bg-primary px-margin"
      style={{ paddingTop: insets.top + space.hero, paddingBottom: insets.bottom + space.group }}
    >
      <StatusBar style={scheme === "dark" ? "dark" : "light"} />
      <View>
        <Text
          accessibilityRole="header"
          className="font-bold text-primary-foreground"
          style={{ fontSize: 52, lineHeight: 62, letterSpacing: -1.5 }}
        >
          QuickShift
        </Text>
        <Text className="mt-stack text-[17px] leading-[22px] text-primary-foreground">Uganda</Text>
      </View>
      <View>
        <Text className="text-[28px] font-semibold leading-[34px] text-primary-foreground">
          The shift that fits you, first.
        </Text>
        <Text className="mt-item text-[17px] leading-[22px] text-primary-foreground">
          Sign-in with your QuickShift account is being connected.
        </Text>
      </View>
    </View>
  );
}
