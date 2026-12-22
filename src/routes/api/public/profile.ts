import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPatch, apiPost } from "@/lib/api-route";
import { Me, PROFILE_COLUMNS, Role, signAvatars, toPerson } from "@/lib/api-schemas/quickshift";

export const Route = createFileRoute("/api/public/profile")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "chooseRole",
        summary: "Sets the account's one role. It can only be chosen once.",
        input: z.object({ role: Role, businessName: z.string().trim().min(1).max(120).optional() }),
        output: z.object({ role: Role }),
        handler: async ({ input, supabase, userId }) => {
          const { error } = await supabase.rpc("set_my_role", {
            _role: input.role,
            ...(input.businessName ? { _business_name: input.businessName } : {}),
          });
          if (error) throw error;
          const { data, error: readError } = await supabase.from("user_roles").select("role").eq("user_id", userId);
          if (readError) throw readError;
          const role = data[0]?.role;
          if (!role) throw apiError(409, "The role could not be saved");
          return { role };
        },
      }),
      apiPatch({
        name: "updateProfile",
        input: z.object({
          fullName: z.string().trim().min(1).max(120).optional(),
          location: z.string().trim().min(1).max(120).optional(),
          about: z.string().trim().max(1000).optional(),
          skills: z.array(z.string().trim().min(1).max(60)).max(12).optional(),
          businessName: z.string().trim().min(1).max(120).optional(),
        }),
        output: Me,
        handler: async ({ input, supabase, userId }) => {
          const roles = await supabase.from("user_roles").select("role").eq("user_id", userId);
          if (roles.error) throw roles.error;
          const role = roles.data[0]?.role ?? null;
          // Only a business carries a business name: the name is what marks a profile as a business.
          const { data, error } = await supabase
            .from("profiles")
            .update({
              ...(input.fullName !== undefined ? { full_name: input.fullName } : {}),
              ...(input.location !== undefined ? { location: input.location } : {}),
              ...(input.about !== undefined ? { about: input.about } : {}),
              ...(input.skills !== undefined ? { skills: input.skills } : {}),
              ...(input.businessName !== undefined && role === "business" ? { business_name: input.businessName } : {}),
            })
            .eq("id", userId)
            .select(PROFILE_COLUMNS)
            .single();
          if (error) throw error;
          return { ...toPerson(data, await signAvatars(supabase, [data])), role };
        },
      }),
    ),
  },
});
