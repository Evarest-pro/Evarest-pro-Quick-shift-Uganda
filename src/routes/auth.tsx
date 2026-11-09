import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { BriefcaseBusiness, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Header } from "./index";

type Search = { mode?: "signin" | "signup"; role?: "worker" | "business" };

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    ...(s['mode'] === "signup" || s['mode'] === "signin" ? { mode: s['mode'] as 'signin' | 'signup' } : {}),
    ...(s['role'] === "worker" || s['role'] === "business" ? { role: s['role'] as 'worker' | 'business' } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Sign in — QuickShift Uganda" },
      { name: "description", content: "Sign in or create a QuickShift account as a worker or business." },
      { property: "og:title", content: "Sign in — QuickShift Uganda" },
      { property: "og:description", content: "Create your worker or business account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

const inputCls = "mt-1 min-h-11 w-full rounded-lg border bg-card px-3 text-base font-normal transition-colors focus:border-primary";
const GOOGLE_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>';

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">(search.mode ?? "signin");
  const [role, setRole] = useState<"worker" | "business">(search.role ?? "worker");
  const [name, setName] = useState("");
  const [bizName, setBizName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        toast.success("Check your email for a reset link");
      } else if (mode === "signup") {
        if (!name.trim()) throw new Error("Please enter your name");
        const { data, error } = await supabase.auth.signUp({
          email, password,
          options: { emailRedirectTo: window.location.origin, data: { full_name: name.trim(), role, business_name: role === "business" ? bizName.trim() : null } },
        });
        if (error) throw error;
        if (data.session) navigate({ to: "/app" }); else setSent(true);
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate({ to: "/app" });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally { setBusy(false); }
  };

  const google = async () => {
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (result.error) { toast.error("Google sign-in failed"); return; }
    if (result.redirected) return;
    navigate({ to: "/app" });
  };

  return (
    <div className="min-h-screen bg-background font-sans text-foreground">
      <Header />
      <main className="fade-in mx-auto max-w-md space-y-5 px-4 pb-10 pt-6">
        {sent ? (
          <div className="card-soft p-6 text-center">
            <h1 className="text-xl font-bold">Check your email</h1>
            <p className="mt-2 text-sm text-muted-foreground">We sent a confirmation link to {email}. Open it to finish creating your account.</p>
          </div>
        ) : (<>
          <h1 className="text-2xl font-bold">{mode === "signup" ? "Create your account" : mode === "forgot" ? "Reset your password" : "Welcome back"}</h1>
          {mode !== "forgot" && (<>
            <button type="button" onClick={google} className="press flex min-h-11 w-full items-center justify-center gap-[10px] rounded-full border border-[#747775] bg-[#FFFFFF] px-3 text-sm font-medium text-[#1F1F1F]">
              <span aria-hidden="true" className="h-[18px] w-[18px]" dangerouslySetInnerHTML={{ __html: GOOGLE_SVG }} />Continue with Google
            </button>
            {mode === "signup" && <p className="text-xs text-muted-foreground">With Google you'll pick worker or business after signing in.</p>}
            <div className="flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>
          </>)}
          <form onSubmit={submit} className="space-y-4">
            {mode === "signup" && (<>
              <div className="grid grid-cols-2 gap-2" role="group" aria-label="Account type">
                {([["worker", "I want work", UserRound], ["business", "I'm hiring", BriefcaseBusiness]] as const).map(([r, l, Icon]) => (
                  <Button key={r} type="button" variant="ghost" aria-pressed={role === r} onClick={() => setRole(r)}
                    className={`press h-auto min-h-16 flex-col rounded-lg border ${role === r ? "border-primary bg-primary text-primary-foreground" : "bg-card"}`}>
                    <Icon className="h-5 w-5" />{l}
                  </Button>
                ))}
              </div>
              <label className="block text-sm font-semibold">Your name<input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></label>
              {role === "business" && <label className="block text-sm font-semibold">Business name<input className={inputCls} value={bizName} onChange={(e) => setBizName(e.target.value)} /></label>}
            </>)}
            <label className="block text-sm font-semibold">Email<input type="email" required className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} /></label>
            {mode !== "forgot" && <label className="block text-sm font-semibold">Password<input type="password" required minLength={6} className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} /></label>}
            <Button disabled={busy} className="press min-h-12 w-full rounded-full font-bold">
              {busy ? "Please wait…" : mode === "signup" ? "Create account" : mode === "forgot" ? "Send reset link" : "Sign in"}
            </Button>
          </form>
          <div className="flex flex-wrap justify-between gap-2 text-sm">
            {mode === "signin" ? <>
              <button className="text-primary" onClick={() => setMode("signup")}>New here? Create an account</button>
              <button className="text-muted-foreground" onClick={() => setMode("forgot")}>Forgot password?</button>
            </> : <button className="text-primary" onClick={() => setMode("signin")}>Already have an account? Sign in</button>}
          </div>
        </>)}
      </main>
    </div>
  );
}
