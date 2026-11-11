import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { BriefcaseBusiness, Users, ClipboardList, UserRound, Plus, Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { avgRating, canRate, reminders, type Worker, type Job, type BizApp, type WorkerApp, type Rating, type BizProfile } from "@/lib/quickshift";
import { PostJob, Matches, BizApplied, Profile, WorkerJobs, WorkerApps, BizProfileView, Shimmer } from "@/components/quickshift-ui";
import { Header } from "../index";

export const Route = createFileRoute("/_authenticated/app")({
  head: () => ({
    meta: [
      { title: "Your shifts — QuickShift Uganda" },
      { name: "description", content: "Post shifts, find matching workers, apply and review — QuickShift workspace." },
      { property: "og:title", content: "Your shifts — QuickShift Uganda" },
      { property: "og:description", content: "QuickShift worker and business workspace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: App,
});

async function loadAll() {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error("Please sign in to load your workspace");
  const uid = u.user.id;
  const [roles, profiles, jobs, apps, ratings] = await Promise.all([
    supabase.from("user_roles").select("role").eq("user_id", uid),
    supabase.from("profiles").select("*"),
    supabase.from("jobs").select("*").order("created_at", { ascending: false }),
    supabase.from("applications").select("*").order("created_at", { ascending: false }),
    supabase.from("ratings").select("*").order("created_at", { ascending: false }),
  ]);
  const err = roles.error ?? profiles.error ?? jobs.error ?? apps.error ?? ratings.error;
  if (err) throw err;
  const paths = (profiles.data ?? []).map((p) => p.avatar_url).filter((x): x is string => !!x);
  const avatars = new Map<string, string>();
  if (paths.length) {
    const { data: signed } = await supabase.storage.from("avatars").createSignedUrls(paths, 3600);
    for (const s of signed ?? []) if (s.path && s.signedUrl) avatars.set(s.path, s.signedUrl);
  }
  return { avatars, uid, role: (roles.data?.[0]?.role ?? null) as "worker" | "business" | null, profiles: profiles.data ?? [], jobs: jobs.data ?? [], apps: apps.data ?? [], ratings: ratings.data ?? [] };
}

function App() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const q = useQuery({ queryKey: ["qs"], queryFn: loadAll });
  const [tab, setTab] = useState<string | null>(null);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ["qs"] });
  const run = async (p: PromiseLike<{ error: { message: string } | null }>, ok?: string) => {
    const { error } = await p;
    if (error) { toast.error(error.message); return false; }
    if (ok) toast.success(ok);
    await refresh();
    return true;
  };
  const signOut = async () => {
    await qc.cancelQueries(); qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  const d = q.data;
  const header = <Header right={<Button variant="ghost" onClick={signOut} className="min-h-11 px-2 text-sm font-medium text-primary">Sign out</Button>} />;
  if (!d) return <div className="min-h-screen bg-background">{header}<main className="mx-auto max-w-[960px] px-4 pt-5">{q.error ? <p>Could not load. Please refresh.</p> : <Shimmer />}</main></div>;

  const { uid, role } = d;
  if (!role) return <div className="min-h-screen bg-background font-sans text-foreground">{header}<ChooseRole onDone={refresh} /></div>;

  const me = d.profiles.find((p) => p.id === uid);
  const profileById = new Map(d.profiles.map((p) => [p.id, p]));
  const jobs: Job[] = d.jobs.map((j) => ({ id: j.id, title: j.title, location: j.location, skills: j.skills, description: j.description, createdAt: Date.parse(j.created_at), shiftDate: j.shift_date ?? undefined, startTime: j.start_time ?? undefined, endTime: j.end_time ?? undefined, payUgx: j.pay_ugx ?? undefined }));
  const jobById = new Map(d.jobs.map((j) => [j.id, j]));
  const allApps: BizApp[] = d.apps.map((a) => {
    const j = jobById.get(a.job_id);
    const bizName = (a.business_id && profileById.get(a.business_id)?.business_name) || j?.business_name || "Business";
    return {
      id: a.id, jobId: a.job_id, jobTitle: j?.title ?? "Shift", location: j?.location ?? "", workerId: a.worker_id,
      workerName: profileById.get(a.worker_id)?.full_name || "Worker", businessName: bizName, at: Date.parse(a.created_at),
      status: a.status as NonNullable<BizApp["status"]>, completed: a.status === "Completed", rated: a.worker_rated, businessRated: a.business_rated,
    };
  });
  const ratings: Rating[] = d.ratings.map((r) => ({ id: r.id, target: r.target as Rating["target"], ...(r.target_id ? { targetId: r.target_id } : {}), name: r.target_name, stars: r.stars, text: r.text, at: Date.parse(r.created_at) }));
  const av = (p?: { avatar_url: string | null }) => (p?.avatar_url ? d.avatars.get(p.avatar_url) : undefined);
  const workers: Worker[] = d.profiles.filter((p) => !p.business_name && p.id !== uid).map((p) => ({ id: p.id, name: p.full_name || "Worker", location: p.location ?? "Mbarara Central", skills: p.skills, avatar: av(p) }));
  const uploadPhoto = async (f: File) => {
    const ext = f.type === "image/png" ? "png" : f.type === "image/webp" ? "webp" : "jpg";
    const path = `${uid}/avatar-${Date.now()}.${ext}`;
    const up = await supabase.storage.from("avatars").upload(path, f, { contentType: f.type, upsert: true });
    if (up.error) { toast.error(up.error.message); return; }
    await run(supabase.from("profiles").update({ avatar_url: path }).eq("id", uid), "Photo updated");
  };
  const verified = d.profiles.filter((p) => p.verified).map((p) => p.id);
  const profile: Worker = { id: uid, name: me?.full_name ?? "", location: me?.location ?? "Mbarara Central", skills: me?.skills ?? [], avatar: av(me) };
  const biz: BizProfile = { name: me?.business_name ?? "", location: me?.location ?? "Mbarara Central", about: me?.about ?? "", avatar: av(me) };
  const myJobs = jobs.filter((j) => jobById.get(j.id)?.business_id === uid);
  const bizApps = allApps.filter((a) => d.apps.find((x) => x.id === a.id)?.business_id === uid);
  const myApps = allApps.filter((a) => a.workerId === uid);
  const workerApps: WorkerApp[] = myApps.map((a) => ({ id: a.id, jobId: a.jobId, jobTitle: a.jobTitle, location: a.location ?? "", status: a.status ?? "Invited", at: a.at, rated: a.businessRated ?? false, businessName: a.businessName ?? "" }));
  const current = tab ?? (role === "worker" ? "profile" : "post");
  const notes = reminders(role === "worker" ? myApps : bizApps, role);

  const review = async (id: string, target: Rating["target"], stars: number, text: string) => {
    const a = allApps.find((x) => x.id === id);
    const raw = d.apps.find((x) => x.id === id);
    if (!a || !raw || !canRate(a, target) || stars < 1 || stars > 5) return;
    const { error } = await supabase.from("ratings").insert({ application_id: id, target, target_id: target === "worker" ? a.workerId : raw.business_id, target_name: target === "worker" ? a.workerName : a.businessName ?? "", rater_id: uid, stars, text });
    if (error) { toast.error(error.message); return; }
    toast.success("Review saved. Thank you!");
    await refresh();
  };
  const apply = async (jobId: string, ok: string) => {
    const existing = myApps.find((a) => a.jobId === jobId);
    if (existing) { if (existing.status === "Invited") await run(supabase.from("applications").update({ status: "Pending" }).eq("id", existing.id), ok); return; }
    await run(supabase.from("applications").insert({ job_id: jobId, worker_id: uid, business_id: jobById.get(jobId)?.business_id ?? null, status: "Pending" }), ok);
  };

  const tabs = role === "business"
    ? [{ key: "post", label: "Post a Job", icon: Plus }, { key: "matches", label: "Matches", icon: Users }, { key: "applied", label: "Applications", icon: ClipboardList }, { key: "bizprofile", label: "Profile", icon: BriefcaseBusiness }]
    : [{ key: "profile", label: "Profile", icon: UserRound }, { key: "jobs", label: "Jobs", icon: BriefcaseBusiness }, { key: "apps", label: "Applications", icon: ClipboardList }];

  return (
    <div className="min-h-screen bg-background font-sans text-foreground">
      {header}
      <nav className="mx-auto hidden max-w-[960px] gap-2 px-4 pt-3 sm:flex">
        {tabs.map(({ key: k, label: l, icon: Icon }) => (
          <Button variant="ghost" key={k} onClick={() => setTab(k)}
            className={`press min-h-11 rounded-full px-5 text-sm font-semibold ${current === k ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}>
            <Icon aria-hidden="true" className="h-4 w-4" />{l}
          </Button>
        ))}
      </nav>
      <main key={current} className="fade-in mx-auto max-w-[960px] space-y-5 px-4 pb-28 pt-5 sm:pb-10">
        {notes.length > 0 && (
          <section aria-label="Reminders" className="rounded-lg border border-primary bg-secondary p-3">
            <div className="flex items-center gap-2 text-sm font-bold text-secondary-foreground"><Bell className="h-4 w-4" />Reminders ({notes.length})</div>
            <ul className="mt-2 space-y-1">
              {notes.map((n) => <li key={n.id}><button onClick={() => setTab(role === "worker" ? "apps" : "applied")} className="text-left text-sm text-secondary-foreground underline-offset-2 hover:underline">{n.text}</button></li>)}
            </ul>
          </section>
        )}
        {role === "business" ? (
          current === "post" ? <PostJob onPost={async (j) => {
            const { data: row, error } = await supabase.from("jobs").insert({ business_id: uid, business_name: biz.name, title: j.title, location: j.location, skills: j.skills, description: j.description, shift_date: j.shiftDate ?? null, start_time: j.startTime ?? null, end_time: j.endTime ?? null, pay_ugx: j.payUgx ?? null }).select("id").single();
            if (error) { toast.error(error.message); return; }
            await refresh(); setActiveJobId(row.id); setTab("matches");
          }} /> :
          current === "matches" ? <Matches job={myJobs.find((j) => j.id === activeJobId) ?? myJobs[0]} jobs={myJobs} setActive={setActiveJobId} workers={workers}
            verified={verified} ratings={ratings} invited={bizApps}
            onInvite={(w, j) => {
              if (bizApps.some((a) => a.workerId === w.id && a.jobId === j.id)) { toast("Already invited"); return; }
              void run(supabase.from("applications").insert({ job_id: j.id, worker_id: w.id, business_id: uid, status: "Invited" }), `${w.name} invited to apply`);
            }} /> :
          current === "applied" ? <BizApplied uid={uid} apps={bizApps}
            onShortlist={(a) => void run(supabase.from("applications").update({ status: "Shortlisted" }).eq("id", a.id).eq("status", "Pending"), "Worker shortlisted")}
            onComplete={(a) => void run(supabase.from("applications").update({ status: "Completed" }).eq("id", a.id).eq("status", "Shortlisted"), "Shift completed")}
            onRate={(a, s, t) => void review(a.id, "worker", s, t)} /> :
          <BizProfileView profile={biz} rating={avgRating(ratings, "business", biz.name, uid)} completed={bizApps.filter((a) => a.completed).length} posted={myJobs.length} onPhoto={(f) => void uploadPhoto(f)}
            onSave={(p) => void run(supabase.from("profiles").update({ business_name: p.name, location: p.location, about: p.about }).eq("id", uid), "Business profile saved")} />
        ) : (
          current === "profile" ? <Profile onPhoto={(f) => void uploadPhoto(f)} profile={profile} verified={verified.includes(uid)} rating={avgRating(ratings, "worker", profile.name, uid)}
            onVerify={() => void run(supabase.from("profiles").update({ verified: true }).eq("id", uid))}
            onSave={(p) => void run(supabase.from("profiles").update({ full_name: p.name, location: p.location, skills: p.skills }).eq("id", uid), "Profile saved")} /> :
          current === "jobs" ? <WorkerJobs jobs={jobs} profile={profile} applied={workerApps} onApply={(j) => void apply(j.id, `Applied to ${j.title}`)} /> :
          <WorkerApps uid={uid} apps={workerApps} onAccept={(a) => void apply(a.jobId, "Invitation accepted — application submitted")} onRate={(a, s, t) => void review(a.id, "business", s, t)} />
        )}
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t bg-card sm:hidden">
        <div className={`mx-auto grid max-w-[960px] ${tabs.length === 4 ? "grid-cols-4" : "grid-cols-3"}`}>
          {tabs.map(({ key: k, label: l, icon: Icon }) => (
            <Button variant="ghost" key={k} onClick={() => setTab(k)}
              className={`press h-auto min-h-16 flex-col gap-0 px-1 py-2 text-[11px] font-semibold ${current === k ? "text-primary" : "text-muted-foreground"}`}>
              <Icon aria-hidden="true" className="mx-auto mb-1 h-5 w-5" />{l}
            </Button>
          ))}
        </div>
      </nav>
    </div>
  );
}

function ChooseRole({ onDone }: { onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const pick = async (role: "worker" | "business") => {
    setBusy(true);
    const { error } = await supabase.rpc("set_my_role", { _role: role });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    onDone();
  };
  return (
    <main className="fade-in mx-auto max-w-md space-y-4 px-4 pt-6">
      <h1 className="text-2xl font-bold">How will you use QuickShift?</h1>
      <p className="text-sm text-muted-foreground">You can only choose once.</p>
      <Button disabled={busy} onClick={() => pick("worker")} className="press min-h-16 w-full rounded-lg"><UserRound />I'm looking for work</Button>
      <Button disabled={busy} variant="outline" onClick={() => pick("business")} className="press min-h-16 w-full rounded-lg"><BriefcaseBusiness />I'm hiring</Button>
    </main>
  );
}
