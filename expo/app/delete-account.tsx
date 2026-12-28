import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { deleteAccount } from "@/lib/api.gen";
import { signOut } from "@/lib/supabase-auth";
import { readable, space, useThemeColors } from "@/lib/theme-layout";

const REMOVED = [
  "Your profile, photo and sign-in",
  "Shifts you posted and applications you made",
  "Your messages",
  "Reviews you wrote and reviews about you",
];

export default function DeleteAccountScreen() {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  async function remove() {
    setProblem("");
    setBusy(true);
    try {
      await deleteAccount();
    } catch {
      setBusy(false);
      return setProblem("Your account wasn't deleted. Check your connection and try again.");
    }
    // The account is gone; clearing the saved sign-in returns the app to the sign-in screen.
    await signOut().catch(() => undefined);
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ padding: space.margin, paddingBottom: insets.bottom + space.group }}
    >
      <View style={readable} className="gap-item">
        <Text accessibilityRole="header" className="text-[28px] font-bold leading-[34px] text-foreground">Delete your account?</Text>
        <Text className="text-muted-foreground">This removes everything below for good. It cannot be undone.</Text>
        <View className="gap-stack">
          {REMOVED.map((line) => (
            <Text key={line} className="text-[17px] leading-[24px] text-foreground">• {line}</Text>
          ))}
        </View>
        {problem ? <Text accessibilityRole="alert" className="text-[15px]" style={{ color: c.destructive }}>{problem}</Text> : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Delete my account"
          disabled={busy}
          onPress={() => void remove()}
          className={busy ? "mt-item min-h-[50px] items-center justify-center rounded-xl px-5 opacity-60" : "mt-item min-h-[50px] items-center justify-center rounded-xl px-5 active:opacity-80"}
          style={{ backgroundColor: c.destructive }}
        >
          <Text className="text-[17px] font-semibold text-white">{busy ? "Deleting…" : "Delete my account"}</Text>
        </Pressable>
        <Button variant="tinted" disabled={busy} onPress={() => router.back()}>Keep my account</Button>
      </View>
    </ScrollView>
  );
}
