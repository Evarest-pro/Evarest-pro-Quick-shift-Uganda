import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/account")({
  server: {
    handlers: apiHandlers(
      apiDelete({
        name: "deleteAccount",
        summary: "Permanently deletes the caller's own account and everything attached to it.",
        output: z.object({ deleted: z.boolean() }),
        handler: async ({ supabase, userId }) => {
          // The caller's own photos go first, while their session can still reach them.
          const photos = await supabase.storage.from("avatars").list(userId);
          if (photos.data?.length) {
            await supabase.storage.from("avatars").remove(photos.data.map((f) => `${userId}/${f.name}`));
          }
          const { error } = await supabase.rpc("delete_my_account");
          if (error) throw error;
          // Removing the sign-in itself is the one privileged step, scoped to the verified caller.
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const removed = await supabaseAdmin.auth.admin.deleteUser(userId);
          if (removed.error) throw removed.error;
          return { deleted: true };
        },
      }),
    ),
  },
});
