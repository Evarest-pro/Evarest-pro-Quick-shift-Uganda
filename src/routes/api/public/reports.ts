import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/reports")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "reportUser",
        summary: "Reports another person, optionally about one application's messages or review.",
        input: z.object({
          userId: z.uuid(),
          reason: z.string().trim().min(1).max(60),
          note: z.string().trim().max(1000).default(""),
          applicationId: z.uuid().optional(),
        }),
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          if (input.userId === userId) throw apiError(400, "You cannot report yourself");
          const { data, error } = await supabase
            .from("content_reports")
            .insert({
              reporter_id: userId,
              reported_user_id: input.userId,
              reason: input.reason,
              note: input.note,
              application_id: input.applicationId ?? null,
            })
            .select("id")
            .single();
          if (error) throw error;
          return { id: data.id };
        },
      }),
    ),
  },
});
