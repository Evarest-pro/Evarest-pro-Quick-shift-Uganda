import { createFileRoute } from "@tanstack/react-router";

import { apiGet, apiHandlers } from "@/lib/api-route";
import {
  APPLICATION_COLUMNS, JOB_COLUMNS, PROFILE_COLUMNS, RATING_COLUMNS, Workspace,
  signAvatars, toApplication, toJob, toPerson, toRating,
} from "@/lib/api-schemas/quickshift";

export const Route = createFileRoute("/api/public/workspace")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getWorkspace",
        summary: "Everything the signed-in worker or business sees: profile, people, shifts, applications and reviews.",
        output: Workspace,
        handler: async ({ supabase, userId }) => {
          const [roles, profiles, jobs, apps, ratings, blocks] = await Promise.all([
            supabase.from("user_roles").select("role").eq("user_id", userId),
            supabase.from("profiles").select(PROFILE_COLUMNS).order("id"),
            supabase.from("jobs").select(JOB_COLUMNS).order("created_at", { ascending: false }).order("id"),
            supabase.from("applications").select(APPLICATION_COLUMNS).order("created_at", { ascending: false }).order("id"),
            supabase.from("ratings").select(RATING_COLUMNS).order("created_at", { ascending: false }).order("id"),
            supabase.from("user_blocks").select("blocked_id").eq("blocker_id", userId),
          ]);
          const error = roles.error ?? profiles.error ?? jobs.error ?? apps.error ?? ratings.error ?? blocks.error;
          if (error) throw error;
          const rows = profiles.data ?? [];
          const avatars = await signAvatars(supabase, rows);
          const mine = rows.find((p) => p.id === userId);
          return {
            me: {
              ...(mine
                ? toPerson(mine, avatars)
                : { id: userId, fullName: "", businessName: null, location: null, about: "", skills: [], verified: false, avatarUrl: null }),
              role: roles.data?.[0]?.role ?? null,
            },
            people: rows.filter((p) => p.id !== userId).map((p) => toPerson(p, avatars)),
            jobs: (jobs.data ?? []).map(toJob),
            applications: (apps.data ?? []).map(toApplication),
            ratings: (ratings.data ?? []).map(toRating),
            blockedIds: (blocks.data ?? []).map((b) => b.blocked_id),
          };
        },
      }),
    ),
  },
});
