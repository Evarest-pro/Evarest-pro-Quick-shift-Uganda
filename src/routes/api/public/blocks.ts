import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/blocks")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "blockUser",
        summary: "Hides another person's shifts, applications, messages and reviews from the caller.",
        input: z.object({ userId: z.uuid() }),
        output: z.object({ userId: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          if (input.userId === userId) throw apiError(400, "You cannot block yourself");
          const { error } = await supabase
            .from("user_blocks")
            .upsert({ blocker_id: userId, blocked_id: input.userId }, { onConflict: "blocker_id,blocked_id", ignoreDuplicates: true });
          if (error) throw error;
          return { userId: input.userId };
        },
      }),
    ),
  },
});
