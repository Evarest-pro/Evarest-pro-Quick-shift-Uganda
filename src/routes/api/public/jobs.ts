import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { JOB_COLUMNS, Job, toJob } from "@/lib/api-schemas/quickshift";

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a 24-hour time such as 08:30");

export const Route = createFileRoute("/api/public/jobs")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "createJob",
        summary: "A business posts a shift.",
        input: z.object({
          title: z.string().trim().min(1).max(120),
          location: z.string().trim().min(1).max(120),
          skills: z.array(z.string().trim().min(1).max(60)).min(1).max(12),
          description: z.string().trim().max(1000).default(""),
          shiftDate: z.iso.date(),
          startTime: time,
          endTime: time,
          payUgx: z.number().int().min(1000).max(100_000_000),
        }),
        output: Job,
        handler: async ({ input, supabase, userId }) => {
          const me = await supabase.from("profiles").select("business_name").eq("id", userId).maybeSingle();
          if (me.error) throw me.error;
          if (!me.data?.business_name) throw apiError(403, "Only a business can post a shift");
          const { data, error } = await supabase
            .from("jobs")
            .insert({
              business_id: userId,
              business_name: me.data.business_name,
              title: input.title,
              location: input.location,
              skills: input.skills,
              description: input.description,
              shift_date: input.shiftDate,
              start_time: input.startTime,
              end_time: input.endTime,
              pay_ugx: input.payUgx,
            })
            .select(JOB_COLUMNS)
            .single();
          if (error) throw error;
          return toJob(data);
        },
      }),
    ),
  },
});
