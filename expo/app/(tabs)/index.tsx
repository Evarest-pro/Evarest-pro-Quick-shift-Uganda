import { router } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, RefreshControl, View } from "react-native";

import { FitRing, Reminders, StatusPill, Tags, useTabPadding } from "@/components/qs";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Text } from "@/components/ui/Text";
import { useActions } from "@/lib/actions";
import { matchScore, reminders, shiftSummary } from "@/lib/quickshift";
import { readable, space } from "@/lib/theme-layout";
import { displayName, type Job, useWorkspace, type Workspace } from "@/lib/workspace";

export default function HomeScreen() {
  const { data, role } = useWorkspace();
  if (!data) return null;
  return role === "business" ? <BusinessHome data={data} /> : <WorkerHome data={data} />;
}

function useRefresh() {
  const { refresh } = useWorkspace();
  const [refreshing, setRefreshing] = useState(false);
  return <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void refresh().finally(() => setRefreshing(false)); }} />;
}

const openShift = (id: string) => router.push({ pathname: "/shift/[id]", params: { id } });

function Heading({ title, detail }: { title: string; detail: string }) {
  return (
    <View>
      <Text accessibilityRole="header" className="text-[34px] font-bold leading-[41px] text-foreground">{title}</Text>
      <Text className="mt-inline text-muted-foreground">{detail}</Text>
    </View>
  );
}

function WorkerHome({ data }: { data: Workspace }) {
  const pad = useTabPadding();
  const refreshControl = useRefresh();
  const { apply } = useActions();
  const { me } = data;
  const mine = new Map(data.applications.filter((a) => a.workerId === me.id).map((a) => [a.jobId, a]));
  const jobs = data.jobs
    .map((job) => ({ job, score: matchScore(me.skills, me.location, job.skills, job.location) }))
    .sort((a, b) => b.score - a.score || b.job.createdAt.localeCompare(a.job.createdAt));
  const notes = reminders(data.applications.filter((a) => a.workerId === me.id), "worker", (a) => {
    const job = data.jobs.find((j) => j.id === a.jobId);
    return { shift: job?.title ?? "a shift", other: job?.businessName ?? "A business" };
  });

  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={refreshControl}
      data={jobs}
      keyExtractor={(x) => x.job.id}
      contentContainerStyle={{ ...pad, paddingHorizontal: space.margin, gap: space.item }}
      ListHeaderComponent={
        <View style={readable} className="mb-stack gap-inset">
          <Heading title="Shifts for you" detail={me.location ? `Best fits first · ${me.location}` : "Best fits first"} />
          <Reminders items={notes} />
          {me.skills.length === 0 ? (
            <Card className="gap-item p-inset">
              <Text className="text-foreground">Add your skills and area so each shift shows how well it fits you.</Text>
              <Button variant="tinted" onPress={() => router.navigate("/profile")}>Add my skills</Button>
            </Card>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        <View style={readable} className="items-center gap-stack py-pause">
          <Text variant="subtitle" className="text-center">No shifts posted yet</Text>
          <Text className="text-center text-muted-foreground">New shifts appear here as soon as a business posts one. Pull down to check again.</Text>
        </View>
      }
      renderItem={({ item: { job, score }, index }) => {
        const app = mine.get(job.id);
        const best = index === 0 && score > 0;
        return (
          <Pressable style={readable} accessibilityRole="button" accessibilityLabel={`${job.title}, ${score} percent fit`} onPress={() => openShift(job.id)} className="active:opacity-80">
            <Card className={best ? "gap-item border-2 border-primary p-inset" : "gap-item p-inset"}>
              <View className="flex-row items-start gap-item">
                <View className="flex-1 gap-inline">
                  {best ? <Text className="text-[13px] font-semibold uppercase text-primary">Best fit for you</Text> : null}
                  <Text className={best ? "text-[22px] font-bold leading-[28px] text-foreground" : "text-lg font-semibold text-foreground"}>{job.title}</Text>
                  <Text className="text-[15px] text-muted-foreground">{`${job.businessName ?? "A business"} · ${job.location}`}</Text>
                  {shiftSummary(job) ? <Text className="text-[15px] font-semibold text-foreground">{shiftSummary(job)}</Text> : null}
                </View>
                <FitRing score={score} size={best ? 72 : 52} />
              </View>
              <Tags items={job.skills} />
              {app ? (
                app.status === "Invited" ? <Button onPress={() => void apply(job)}>Accept invitation</Button> : <StatusPill status={app.status} />
              ) : (
                <Button variant={best ? "default" : "tinted"} onPress={() => void apply(job)}>Apply</Button>
              )}
            </Card>
          </Pressable>
        );
      }}
    />
  );
}

function BusinessHome({ data }: { data: Workspace }) {
  const pad = useTabPadding();
  const refreshControl = useRefresh();
  const { me } = data;
  const jobs = data.jobs.filter((j) => j.businessId === me.id);
  const apps = data.applications.filter((a) => a.businessId === me.id);
  const notes = reminders(apps, "business", (a) => ({
    shift: data.jobs.find((j) => j.id === a.jobId)?.title ?? "a shift",
    other: displayName(data.people.find((p) => p.id === a.workerId)),
  }));
  const count = (job: Job) => {
    const mine = apps.filter((a) => a.jobId === job.id && a.status !== "Invited");
    const short = mine.filter((a) => a.status === "Shortlisted").length;
    return `${mine.length} ${mine.length === 1 ? "applicant" : "applicants"}${short ? ` · ${short} shortlisted` : ""}`;
  };

  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={refreshControl}
      data={jobs}
      keyExtractor={(j) => j.id}
      contentContainerStyle={{ ...pad, paddingHorizontal: space.margin, gap: space.item }}
      ListHeaderComponent={
        <View style={readable} className="mb-stack gap-inset">
          <Heading title="Your shifts" detail={displayName(me, true)} />
          <Reminders items={notes} />
          {jobs.length ? <Button onPress={() => router.push("/post-shift")}>Post a shift</Button> : null}
        </View>
      }
      ListEmptyComponent={
        <View style={readable} className="items-center gap-item py-pause">
          <Text variant="subtitle" className="text-center">No shifts yet</Text>
          <Text className="text-center text-muted-foreground">Post your first shift to see the workers who fit it best.</Text>
          <Button onPress={() => router.push("/post-shift")}>Post a shift</Button>
        </View>
      }
      renderItem={({ item: job }) => (
        <Pressable style={readable} accessibilityRole="button" onPress={() => openShift(job.id)} className="active:opacity-80">
          <Card className="gap-inline p-inset">
            <Text variant="subtitle">{job.title}</Text>
            <Text className="text-[15px] text-muted-foreground">{job.location}</Text>
            {shiftSummary(job) ? <Text className="text-[15px] font-semibold text-foreground">{shiftSummary(job)}</Text> : null}
            <Text className="mt-inline text-[15px] font-semibold text-primary">{count(job)}</Text>
          </Card>
        </Pressable>
      )}
    />
  );
}
