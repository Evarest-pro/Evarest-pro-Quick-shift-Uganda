import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { APPLICATION_COLUMNS, Application, toApplication } from "@/lib/api-schemas/quickshift";

export const Route = createFileRoute("/api/public/applications")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "createApplication",
        summary: "A worker applies to a shift (or accepts an invitation); a business invites a worker by naming them.",
        input: z.object({ jobId: z.uuid(), workerId: z.uuid().optional() }),
        output: Application,
        handler: async ({ input, supabase, userId }) => {
          const job = await supabase.from("jobs").select("id, business_id").eq("id", input.jobId).maybeSingle();
          if (job.error) throw job.error;
          if (!job.data) throw apiError(404, "Shift not found");
          const workerId = input.workerId ?? userId;
          const inviting = workerId !== userId;
          if (inviting && job.data.business_id !== userId) throw apiError(403, "Only the business that posted this shift can invite");

          const existing = await supabase
            .from("applications").select(APPLICATION_COLUMNS).eq("job_id", input.jobId).eq("worker_id", workerId).maybeSingle();
          if (existing.error) throw existing.error;
          if (existing.data) {
            if (inviting || existing.data.status !== "Invited") return toApplication(existing.data);
            const accepted = await supabase
              .from("applications").update({ status: "Pending" }).eq("id", existing.data.id).eq("status", "Invited")
              .select(APPLICATION_COLUMNS).single();
            if (accepted.error) throw accepted.error;
            return toApplication(accepted.data);
          }
          const { data, error } = await supabase
            .from("applications")
            .insert({ job_id: input.jobId, worker_id: workerId, business_id: job.data.business_id, status: inviting ? "Invited" : "Pending" })
            .select(APPLICATION_COLUMNS)
            .single();
          if (error) throw error;
          return toApplication(data);
        },
      }),
    ),
  },
});
