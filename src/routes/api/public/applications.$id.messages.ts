import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiGet, apiPost } from "@/lib/api-route";
import { MESSAGE_COLUMNS, Message, toMessage } from "@/lib/api-schemas/quickshift";

export const Route = createFileRoute("/api/public/applications/$id/messages")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMessages",
        summary: "The latest 200 messages between the worker and the business of one application, oldest first.",
        input: z.object({ id: z.uuid() }),
        output: z.object({ messages: z.array(Message) }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("messages").select(MESSAGE_COLUMNS).eq("application_id", input.id)
            .order("created_at", { ascending: false }).order("id").limit(200);
          if (error) throw error;
          return { messages: data.map(toMessage).reverse() };
        },
      }),
      apiPost({
        name: "sendMessage",
        input: z.object({ id: z.uuid(), body: z.string().trim().min(1).max(1000) }),
        output: Message,
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("messages").insert({ application_id: input.id, sender_id: userId, body: input.body })
            .select(MESSAGE_COLUMNS).single();
          if (error) throw error;
          return toMessage(data);
        },
      }),
    ),
  },
});
