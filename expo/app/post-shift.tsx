import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DateField } from "@/components/native/DateField";
import { Chip } from "@/components/qs";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { createJob } from "@/lib/api.gen";
import { LOCATIONS, SKILLS, toDateString, toTimeString } from "@/lib/quickshift";
import { readable, space, useThemeColors } from "@/lib/theme-layout";
import { useWorkspace } from "@/lib/workspace";

const at = (hours: number, addDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + addDays);
  d.setHours(hours, 0, 0, 0);
  return d;
};

function Label({ children }: { children: string }) {
  return <Text className="mt-stack text-[15px] font-semibold text-foreground">{children}</Text>;
}

export default function PostShiftScreen() {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const toast = useToast();
  const { data, patch } = useWorkspace();
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState<string>(data?.me.location ?? LOCATIONS[0]);
  const [skills, setSkills] = useState<string[]>([]);
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(() => at(8, 1));
  const [start, setStart] = useState(() => at(8));
  const [end, setEnd] = useState(() => at(17));
  const [pay, setPay] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  async function post() {
    const payUgx = Number(pay);
    if (!title.trim()) return setProblem("Give the shift a title.");
    if (!skills.length) return setProblem("Choose at least one skill the shift needs.");
    if (!Number.isInteger(payUgx) || payUgx < 1000) return setProblem("Enter the pay in shillings, at least UGX 1,000.");
    setProblem("");
    setBusy(true);
    try {
      const job = await createJob({
        title: title.trim(), location, skills, description: description.trim(),
        shiftDate: toDateString(date), startTime: toTimeString(start), endTime: toTimeString(end), payUgx,
      });
      patch((w) => ({ ...w, jobs: [job, ...w.jobs] }));
      toast.show({ message: "Shift posted", symbol: "checkmark" });
      router.back();
    } catch {
      setProblem("The shift didn't post. Check the details and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: space.margin, paddingBottom: insets.bottom + space.group }}
      >
        <View style={readable} className="gap-stack">
          <Label>Shift title</Label>
          <Input accessibilityLabel="Shift title" placeholder="Weekend cashier" value={title} onChangeText={setTitle} maxLength={120} />
          <Label>Area</Label>
          <View className="flex-row flex-wrap gap-stack">
            {LOCATIONS.map((l) => <Chip key={l} label={l} selected={location === l} onPress={() => setLocation(l)} />)}
          </View>
          <Label>Skills needed</Label>
          <View className="flex-row flex-wrap gap-stack">
            {SKILLS.map((s) => (
              <Chip key={s} label={s} selected={skills.includes(s)} onPress={() => setSkills((v) => (v.includes(s) ? v.filter((x) => x !== s) : [...v, s]))} />
            ))}
          </View>
          <Label>When</Label>
          <DateField label="Date" value={date} onChange={setDate} />
          <DateField label="Starts" value={start} onChange={setStart} mode="time" />
          <DateField label="Ends" value={end} onChange={setEnd} mode="time" />
          <Label>Pay for the shift (UGX)</Label>
          <Input accessibilityLabel="Pay in Uganda shillings" placeholder="30000" value={pay} onChangeText={(t) => setPay(t.replace(/\D/g, ""))} keyboardType="number-pad" maxLength={9} />
          <Label>Details</Label>
          <Input
            accessibilityLabel="Details"
            placeholder="What the worker will do"
            value={description}
            onChangeText={setDescription}
            multiline
            maxLength={1000}
            className="min-h-[96px]"
            style={{ textAlignVertical: "top" }}
          />
          {problem ? <Text accessibilityRole="alert" className="text-[15px]" style={{ color: c.destructive }}>{problem}</Text> : null}
          <Button disabled={busy} onPress={() => void post()} className={busy ? "mt-item opacity-60" : "mt-item"}>Post shift</Button>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
