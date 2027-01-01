import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { Me, PROFILE_COLUMNS, signAvatars, toPerson } from "@/lib/api-schemas/quickshift";

export const Route = createFileRoute("/api/public/profile/verify")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "verifyPhone",
        summary: "Marks the calling worker as verified. The check is simulated: no code is sent.",
        input: z.object({}),
        output: Me,
        handler: async ({ supabase, userId }) => {
          const roles = await supabase.from("user_roles").select("role").eq("user_id", userId);
          if (roles.error) throw roles.error;
          const role = roles.data[0]?.role ?? null;
          if (role !== "worker") throw apiError(403, "Only workers can verify a phone number");
          const { data, error } = await supabase.from("profiles").update({ verified: true }).eq("id", userId).select(PROFILE_COLUMNS).single();
          if (error) throw error;
          return { ...toPerson(data, await signAvatars(supabase, [data])), role };
        },
      }),
    ),
  },
});
