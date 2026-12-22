import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { RATING_COLUMNS, Rating, toRating } from "@/lib/api-schemas/quickshift";

export const Route = createFileRoute("/api/public/ratings")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "createRating",
        summary: "One review per side, only after the shift is completed. Who is reviewed follows from who is asking.",
        input: z.object({ applicationId: z.uuid(), stars: z.number().int().min(1).max(5), text: z.string().trim().max(500).default("") }),
        output: Rating,
        handler: async ({ input, supabase, userId }) => {
          const app = await supabase
            .from("applications").select("id, job_id, worker_id, business_id, status, worker_rated, business_rated")
            .eq("id", input.applicationId).maybeSingle();
          if (app.error) throw app.error;
          if (!app.data) throw apiError(404, "Application not found");
          const a = app.data;
          const asBusiness = a.business_id === userId;
          if (!asBusiness && a.worker_id !== userId) throw apiError(403, "You were not part of this shift");
          if (a.status !== "Completed") throw apiError(409, "You can review once the shift is marked as completed");
          if (asBusiness ? a.worker_rated : a.business_rated) throw apiError(409, "You have already reviewed this shift");
          const targetId = asBusiness ? a.worker_id : a.business_id;
          if (!targetId) throw apiError(409, "This shift has no business to review");
          const who = await supabase.from("profiles").select("full_name, business_name").eq("id", targetId).maybeSingle();
          if (who.error) throw who.error;
          const { data, error } = await supabase
            .from("ratings")
            .insert({
              application_id: a.id,
              target: asBusiness ? "worker" : "business",
              target_id: targetId,
              target_name: (asBusiness ? who.data?.full_name : who.data?.business_name) ?? "",
              rater_id: userId,
              stars: input.stars,
              text: input.text,
            })
            .select(RATING_COLUMNS)
            .single();
          if (error) throw error;
          return toRating(data);
        },
      }),
    ),
  },
});
