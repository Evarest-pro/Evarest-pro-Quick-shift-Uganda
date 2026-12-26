import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { chooseRole } from "@/lib/api.gen";
import { signOut } from "@/lib/supabase-auth";
import { readable, space, useThemeColors } from "@/lib/theme-layout";
import { cn } from "@/lib/utils";
import { type Role, useWorkspace } from "@/lib/workspace";

const CHOICES: { role: Role; title: string; detail: string }[] = [
  { role: "worker", title: "I'm looking for work", detail: "See shifts that fit your skills and apply." },
  { role: "business", title: "I'm hiring", detail: "Post shifts and find matching workers." },
];

export default function ChooseRoleScreen() {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const { refresh } = useWorkspace();
  const [role, setRole] = useState<Role | null>(null);
  const [businessName, setBusinessName] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  async function save() {
    if (!role) return setProblem("Choose how you'll use QuickShift.");
    const name = businessName.trim();
    if (role === "business" && !name) return setProblem("Enter your business name.");
    setProblem("");
    setBusy(true);
    try {
      await chooseRole(role === "business" ? { role, businessName: name } : { role });
      await refresh();
    } catch {
      setProblem("We couldn't save your choice. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top + space.pause, paddingBottom: insets.bottom + space.group, paddingHorizontal: space.margin }}
      >
        <View style={readable} className="gap-item">
          <Text accessibilityRole="header" className="text-[34px] font-bold leading-[41px] text-foreground">How will you use QuickShift?</Text>
          <Text className="mb-item text-muted-foreground">This is set once for your account.</Text>
          {CHOICES.map((choice) => {
            const selected = role === choice.role;
            return (
              <Pressable
                key={choice.role}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => { setRole(choice.role); setProblem(""); }}
                className={cn("min-h-[44px] rounded-card border-2 bg-card p-inset active:opacity-80", selected ? "border-primary" : "border-border")}
              >
                <Text variant="subtitle">{choice.title}</Text>
                <Text className="mt-inline text-muted-foreground">{choice.detail}</Text>
              </Pressable>
            );
          })}
          {role === "business" ? (
            <Input accessibilityLabel="Business name" placeholder="Business name" value={businessName} onChangeText={setBusinessName} maxLength={120} />
          ) : null}
          {problem ? <Text accessibilityRole="alert" className="text-[15px]" style={{ color: c.destructive }}>{problem}</Text> : null}
          <Button disabled={busy} onPress={() => void save()} className={cn("mt-item", busy && "opacity-60")}>Continue</Button>
          <Button variant="ghost" onPress={() => void signOut()}>Sign out</Button>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
