import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { Header } from "./index";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Set a new password — QuickShift Uganda" },
      { name: "description", content: "Choose a new password for your QuickShift account." },
      { property: "og:title", content: "Set a new password — QuickShift Uganda" },
      { property: "og:description", content: "Reset your QuickShift password." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="min-h-screen bg-background font-sans text-foreground">
      <Header />
      <main className="mx-auto max-w-md space-y-4 px-4 pt-6">
        <h1 className="text-2xl font-bold">Set a new password</h1>
        <form className="space-y-4" onSubmit={async (e) => {
          e.preventDefault(); setBusy(true);
          const { error } = await supabase.auth.updateUser({ password });
          setBusy(false);
          if (error) { toast.error(error.message); return; }
          toast.success("Password updated"); navigate({ to: "/app" });
        }}>
          <label className="block text-sm font-semibold">New password
            <input type="password" required minLength={6} className="mt-1 min-h-11 w-full rounded-lg border bg-card px-3" value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          <Button disabled={busy} className="min-h-12 w-full rounded-full font-bold">Save password</Button>
        </form>
      </main>
    </div>
  );
}
