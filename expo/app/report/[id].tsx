import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Chip } from "@/components/qs";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { useActions } from "@/lib/actions";
import { reportUser } from "@/lib/api.gen";
import { readable, space, useThemeColors } from "@/lib/theme-layout";

const REASONS = ["Harassment or abuse", "Scam or fraud", "Inappropriate content", "Unsafe work or no-show", "Something else"];

export default function ReportScreen() {
  const { id, applicationId } = useLocalSearchParams<{ id: string; applicationId?: string }>();
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const toast = useToast();
  const { block } = useActions();
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  async function send(alsoBlock: boolean) {
    if (!reason) return setProblem("Choose what happened.");
    setProblem("");
    setBusy(true);
    try {
      await reportUser({ userId: id, reason, note: note.trim(), ...(applicationId ? { applicationId } : {}) });
      toast.show({ message: "Report sent. Thank you.", symbol: "checkmark" });
      if (alsoBlock) await block(id);
      if (alsoBlock) router.dismissTo("/");
      else router.back();
    } catch {
      setProblem("Your report didn't send. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: space.margin, paddingBottom: insets.bottom + space.group }}>
        <View style={readable} className="gap-item">
          <Text accessibilityRole="header" className="text-[28px] font-bold leading-[34px] text-foreground">What happened?</Text>
          <Text className="text-muted-foreground">Your report is private. The other person is not told who sent it.</Text>
          <View className="flex-row flex-wrap gap-stack">
            {REASONS.map((r) => <Chip key={r} label={r} selected={reason === r} onPress={() => { setReason(r); setProblem(""); }} />)}
          </View>
          <Input accessibilityLabel="Details" placeholder="Add details (optional)" value={note} onChangeText={setNote} multiline maxLength={1000} className="min-h-[96px]" style={{ textAlignVertical: "top" }} />
          {problem ? <Text accessibilityRole="alert" className="text-[15px]" style={{ color: c.destructive }}>{problem}</Text> : null}
          <Button disabled={busy} onPress={() => void send(false)} className={busy ? "opacity-60" : ""}>Send report</Button>
          <Button variant="tinted" disabled={busy} onPress={() => void send(true)}>Send report and block</Button>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
