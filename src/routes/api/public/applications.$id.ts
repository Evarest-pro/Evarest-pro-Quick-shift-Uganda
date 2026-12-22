import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPatch } from "@/lib/api-route";
import { APPLICATION_COLUMNS, Application, toApplication } from "@/lib/api-schemas/quickshift";

// The database enforces the same steps; checking here gives the phone a clear answer instead of a server error.
const STEP = { Pending: "Invited", Shortlisted: "Pending", Completed: "Shortlisted" } as const;

export const Route = createFileRoute("/api/public/applications/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "updateApplicationStatus",
        summary: "Worker accepts an invitation (Pending); the business shortlists, then marks the shift completed.",
        input: z.object({ id: z.uuid(), status: z.enum(["Pending", "Shortlisted", "Completed"]) }),
        output: Application,
        handler: async ({ input, supabase, userId }) => {
          const current = await supabase.from("applications").select(APPLICATION_COLUMNS).eq("id", input.id).maybeSingle();
          if (current.error) throw current.error;
          if (!current.data) throw apiError(404, "Application not found");
          const from = STEP[input.status];
          const actor = input.status === "Pending" ? current.data.worker_id : current.data.business_id;
          if (actor !== userId) throw apiError(403, "You cannot make this change");
          if (current.data.status !== from) throw apiError(409, `This application is ${current.data.status}, so it cannot become ${input.status}`);
          const { data, error } = await supabase
            .from("applications").update({ status: input.status }).eq("id", input.id).eq("status", from)
            .select(APPLICATION_COLUMNS).maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(409, "This application changed in the meantime");
          return toApplication(data);
        },
      }),
    ),
  },
});
