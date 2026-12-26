import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState } from "@/components/native/EmptyState";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { RatingInput } from "@/components/ui/RatingInput";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { createRating } from "@/lib/api.gen";
import { readable, space, useThemeColors } from "@/lib/theme-layout";
import { displayName, useWorkspace } from "@/lib/workspace";

const WORDS = ["Tap a star to rate", "Poor", "Fair", "Good", "Very good", "Excellent"];

export default function ReviewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, role, patch } = useWorkspace();
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const toast = useToast();
  const [stars, setStars] = useState(0);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const app = data?.applications.find((a) => a.id === id);
  const job = data?.jobs.find((j) => j.id === app?.jobId);
  const business = role === "business";
  if (!data || !app || app.status !== "Completed" || (business ? app.workerRated : app.businessRated)) {
    return <View className="flex-1 bg-background"><EmptyState title="Nothing to review here" description="Reviews open once a shift is completed, one per shift." action={{ label: "Go back", onPress: () => router.back() }} /></View>;
  }
  const name = business ? displayName(data.people.find((p) => p.id === app.workerId)) : job?.businessName ?? "the business";

  async function save() {
    if (!app) return;
    if (stars < 1) return setProblem("Choose a star rating first.");
    setProblem("");
    setBusy(true);
    try {
      const rating = await createRating({ applicationId: app.id, stars, text: text.trim() });
      patch((w) => ({
        ...w,
        ratings: [rating, ...w.ratings],
        applications: w.applications.map((a) => (a.id === app.id ? { ...a, ...(business ? { workerRated: true } : { businessRated: true }) } : a)),
      }));
      toast.show({ message: "Review saved", symbol: "checkmark" });
      router.back();
    } catch {
      setProblem("Your review didn't save. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: space.margin, paddingBottom: insets.bottom + space.group }}>
        <View style={readable} className="gap-item">
          <Text accessibilityRole="header" className="text-[28px] font-bold leading-[34px] text-foreground">{`How was ${name}?`}</Text>
          {job ? <Text className="text-muted-foreground">{job.title}</Text> : null}
          <View className="items-center gap-stack py-inset">
            <RatingInput value={stars} onChange={setStars} accessibilityLabel="Overall rating" size={40} tint={c.primary} />
            <Text className="font-semibold text-foreground">{WORDS[stars] ?? ""}</Text>
          </View>
          <Input accessibilityLabel="Review" placeholder="Share a few words (optional)" value={text} onChangeText={setText} multiline maxLength={500} className="min-h-[96px]" style={{ textAlignVertical: "top" }} />
          {problem ? <Text accessibilityRole="alert" className="text-[15px]" style={{ color: c.destructive }}>{problem}</Text> : null}
          <Button disabled={busy} onPress={() => void save()} className={busy ? "opacity-60" : ""}>Submit review</Button>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
