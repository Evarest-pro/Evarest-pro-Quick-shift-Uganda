import { router } from "expo-router";
import { useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";

import { MenuButton } from "@/components/native/MenuButton";
import { Avatar, FitRing, Stars, StatusPill, useTabPadding, Verified } from "@/components/qs";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Text } from "@/components/ui/Text";
import { useActions } from "@/lib/actions";
import { matchScore, shiftSummary } from "@/lib/quickshift";
import { readable, space } from "@/lib/theme-layout";
import { displayName, useWorkspace } from "@/lib/workspace";

export default function ApplicationsScreen() {
  const { data, role, refresh } = useWorkspace();
  const pad = useTabPadding();
  const { setStatus, block } = useActions();
  const [refreshing, setRefreshing] = useState(false);
  if (!data) return null;
  const business = role === "business";
  const { me } = data;
  const apps = data.applications
    .filter((a) => (business ? a.businessId === me.id : a.workerId === me.id))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void refresh().finally(() => setRefreshing(false)); }} />}
      data={apps}
      keyExtractor={(a) => a.id}
      contentContainerStyle={{ ...pad, paddingHorizontal: space.margin, gap: space.item }}
      ListHeaderComponent={
        <View style={readable} className="mb-stack">
          <Text accessibilityRole="header" className="text-[34px] font-bold leading-[41px] text-foreground">{business ? "Applicants" : "Applications"}</Text>
          <Text className="mt-inline text-muted-foreground">{business ? "Shortlist, complete and review your workers." : "Track every shift you applied to."}</Text>
        </View>
      }
      ListEmptyComponent={
        <View style={readable} className="items-center gap-item py-pause">
          <Text variant="subtitle" className="text-center">{business ? "No applicants yet" : "No applications yet"}</Text>
          <Text className="text-center text-muted-foreground">
            {business ? "Workers who apply to your shifts, and the ones you invite, appear here." : "Shifts you apply to, and invitations from businesses, appear here."}
          </Text>
          <Button onPress={() => (business ? router.push("/post-shift") : router.navigate("/"))}>{business ? "Post a shift" : "Find shifts"}</Button>
        </View>
      }
      renderItem={({ item: app }) => {
        const job = data.jobs.find((j) => j.id === app.jobId);
        const otherId = business ? app.workerId : app.businessId;
        const other = data.people.find((p) => p.id === otherId);
        const name = business ? displayName(other) : job?.businessName ?? displayName(other, true);
        const temp = app.id.startsWith("temp-");
        return (
          <Card style={readable} className="gap-item p-inset">
            <View className="flex-row items-start gap-item">
              <Avatar uri={other?.avatarUrl ?? null} name={name} />
              <View className="flex-1 gap-inline">
                <Text variant="subtitle">{business ? name : job?.title ?? "Shift"}</Text>
                <Text className="text-[15px] text-muted-foreground">{business ? job?.title ?? "Shift" : `${name}${job ? ` · ${job.location}` : ""}`}</Text>
                {job && shiftSummary(job) ? <Text className="text-[15px] font-semibold text-foreground">{shiftSummary(job)}</Text> : null}
                <View className="flex-row flex-wrap items-center gap-item">
                  <StatusPill status={app.status} />
                  {business && other?.verified ? <Verified /> : null}
                  <Stars ratings={data.ratings} target={business ? "worker" : "business"} id={otherId} />
                </View>
              </View>
              {business && job && other ? <FitRing score={matchScore(other.skills, other.location, job.skills, job.location)} /> : null}
            </View>
            {temp ? null : (
              <View className="flex-row flex-wrap items-center gap-stack">
                {!business && app.status === "Invited" ? <Button onPress={() => void setStatus(app, "Pending", "Invitation accepted")}>Accept invitation</Button> : null}
                {business && app.status === "Pending" ? <Button onPress={() => void setStatus(app, "Shortlisted", "Shortlisted")}>Shortlist</Button> : null}
                {business && app.status === "Shortlisted" ? <Button onPress={() => void setStatus(app, "Completed", "Shift marked as completed")}>Mark as completed</Button> : null}
                {app.status === "Completed" && !(business ? app.workerRated : app.businessRated) ? (
                  <Button onPress={() => router.push({ pathname: "/review/[id]", params: { id: app.id } })}>{business ? "Rate worker" : "Rate job"}</Button>
                ) : null}
                <Button variant="tinted" onPress={() => router.push({ pathname: "/chat/[id]", params: { id: app.id } })}>Message</Button>
                {otherId ? (
                  <MenuButton
                    label="More"
                    systemImage="ellipsis"
                    actions={[
                      { label: `Report ${name}`, onPress: () => router.push({ pathname: "/report/[id]", params: { id: otherId, applicationId: app.id } }) },
                      { label: `Block ${name}`, destructive: true, onPress: () => void block(otherId) },
                    ]}
                  />
                ) : null}
              </View>
            )}
          </Card>
        );
      }}
    />
  );
}
