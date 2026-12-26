import { Stack, useLocalSearchParams } from "expo-router";
import { FlatList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState } from "@/components/native/EmptyState";
import { Avatar, FitRing, Stars, StatusPill, Tags, Verified } from "@/components/qs";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Text } from "@/components/ui/Text";
import { useActions } from "@/lib/actions";
import { matchScore, shiftSummary } from "@/lib/quickshift";
import { readable, space } from "@/lib/theme-layout";
import { displayName, useWorkspace } from "@/lib/workspace";
import { router } from "expo-router";

export default function ShiftScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, role } = useWorkspace();
  const insets = useSafeAreaInsets();
  const { apply, invite } = useActions();
  const job = data?.jobs.find((j) => j.id === id);
  if (!data || !job) {
    return (
      <View className="flex-1 bg-background">
        <Stack.Screen options={{ title: "Shift" }} />
        <EmptyState title="This shift is no longer available" action={{ label: "Back to shifts", onPress: () => router.back() }} />
      </View>
    );
  }
  const { me } = data;
  const owner = role === "business" && job.businessId === me.id;
  const myApp = data.applications.find((a) => a.jobId === job.id && a.workerId === me.id);
  const myScore = matchScore(me.skills, me.location, job.skills, job.location);
  const workers = owner
    ? data.people
        .filter((p) => p.id !== me.id)
        .map((p) => ({ p, score: matchScore(p.skills, p.location, job.skills, job.location), app: data.applications.find((a) => a.jobId === job.id && a.workerId === p.id) }))
        .sort((a, b) => b.score - a.score)
    : [];

  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      data={workers}
      keyExtractor={(w) => w.p.id}
      contentContainerStyle={{ padding: space.margin, paddingBottom: insets.bottom + space.group, gap: space.item }}
      ListHeaderComponent={
        <View style={readable} className="gap-item">
          <Stack.Screen options={{ title: owner ? "Matching workers" : "Shift" }} />
          <View className="flex-row items-start gap-item">
            <View className="flex-1 gap-inline">
              <Text accessibilityRole="header" className="text-[28px] font-bold leading-[34px] text-foreground">{job.title}</Text>
              <Text className="text-muted-foreground">{`${job.businessName ?? "A business"} · ${job.location}`}</Text>
              {owner ? null : <Stars ratings={data.ratings} target="business" id={job.businessId} />}
            </View>
            {owner ? null : <FitRing score={myScore} size={84} />}
          </View>
          {shiftSummary(job) ? <Text className="text-[17px] font-semibold text-foreground">{shiftSummary(job)}</Text> : null}
          <Tags items={job.skills} />
          {job.description ? <Text className="leading-[22px] text-foreground">{job.description}</Text> : null}
          {owner ? (
            <Text variant="subtitle" className="mt-item">Workers who fit this shift</Text>
          ) : role === "worker" ? (
            myApp && myApp.status !== "Invited" ? <StatusPill status={myApp.status} /> : <Button onPress={() => void apply(job)}>{myApp ? "Accept invitation" : "Apply for this shift"}</Button>
          ) : null}
        </View>
      }
      ListEmptyComponent={owner ? <Text style={readable} className="text-muted-foreground">No workers have joined QuickShift yet. They appear here as they sign up.</Text> : undefined}
      renderItem={({ item: { p, score, app } }) => (
        <Card style={readable} className="gap-item p-inset">
          <View className="flex-row items-start gap-item">
            <Avatar uri={p.avatarUrl} name={displayName(p)} />
            <View className="flex-1 gap-inline">
              <Text variant="subtitle">{displayName(p)}</Text>
              {p.location ? <Text className="text-[15px] text-muted-foreground">{p.location}</Text> : null}
              <View className="flex-row flex-wrap items-center gap-item">
                {p.verified ? <Verified /> : null}
                <Stars ratings={data.ratings} target="worker" id={p.id} />
              </View>
            </View>
            <FitRing score={score} />
          </View>
          <Tags items={p.skills} />
          {app ? <StatusPill status={app.status} /> : <Button variant="tinted" onPress={() => void invite(job, p.id)}>Invite to this shift</Button>}
        </Card>
      )}
    />
  );
}
