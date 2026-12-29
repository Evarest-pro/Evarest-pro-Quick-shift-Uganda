import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { Me, PROFILE_COLUMNS, signAvatars, toPerson } from "@/lib/api-schemas/quickshift";

const EXTENSIONS = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;

export const Route = createFileRoute("/api/public/profile/avatar")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "uploadAvatar",
        summary: "Replaces the caller's profile photo. The phone sends a small, already resized image.",
        input: z.object({
          base64: z.string().min(1).max(900_000),
          contentType: z.enum(["image/jpeg", "image/png", "image/webp"]),
        }),
        output: Me,
        handler: async ({ input, supabase, userId }) => {
          let bytes: Uint8Array;
          try {
            bytes = Uint8Array.from(atob(input.base64), (ch) => ch.charCodeAt(0));
          } catch {
            throw apiError(400, "The photo could not be read");
          }
          if (bytes.byteLength === 0) throw apiError(400, "The photo could not be read");
          const before = await supabase.from("profiles").select("avatar_url").eq("id", userId).maybeSingle();
          if (before.error) throw before.error;
          // The folder is the caller's own ID: storage rules refuse any other.
          const path = `${userId}/avatar-${Date.now()}.${EXTENSIONS[input.contentType]}`;
          const up = await supabase.storage.from("avatars").upload(path, bytes, { contentType: input.contentType, upsert: true });
          if (up.error) throw apiError(400, "The photo could not be saved");
          const { data, error } = await supabase.from("profiles").update({ avatar_url: path }).eq("id", userId).select(PROFILE_COLUMNS).single();
          if (error) throw error;
          const old = before.data?.avatar_url;
          if (old && old !== path && old.startsWith(`${userId}/`)) await supabase.storage.from("avatars").remove([old]);
          const roles = await supabase.from("user_roles").select("role").eq("user_id", userId);
          if (roles.error) throw roles.error;
          return { ...toPerson(data, await signAvatars(supabase, [data])), role: roles.data[0]?.role ?? null };
        },
      }),
    ),
  },
});
