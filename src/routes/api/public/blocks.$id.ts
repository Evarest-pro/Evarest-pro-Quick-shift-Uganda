import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/blocks/$id")({
  server: {
    handlers: apiHandlers(
      apiDelete({
        name: "unblockUser",
        input: z.object({ id: z.uuid() }),
        output: z.object({ userId: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          const { error } = await supabase.from("user_blocks").delete().eq("blocker_id", userId).eq("blocked_id", input.id);
          if (error) throw error;
          return { userId: input.id };
        },
      }),
    ),
  },
});
