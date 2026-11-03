import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  SKILLS, LOCATIONS, SEED_WORKERS, SEED_JOBS, SEED_RATINGS, matchScore, avgRating, load, save,
  type Worker, type Job, type BizApp, type WorkerApp, type Rating, type BizProfile,
} from "@/lib/quickshift";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "QuickShift Uganda — Casual shifts matched by skill" },
      { name: "description", content: "Match informal workers in Mbarara to short shifts using cosine similarity of skills." },
      { property: "og:title", content: "QuickShift Uganda" },
      { property: "og:description", content: "Casual labour matching for Mbarara, Uganda." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: App,
});

type Role = "business" | "worker" | null;
const DEFAULT_PROFILE: Worker = { id: "me", name: "", location: "Mbarara Central", skills: [] };
const DEFAULT_BIZ: BizProfile = { name: "Mbarara Fresh Mart", location: "Mbarara Central", about: "Family-run supermarket hiring weekend and holiday shift staff." };

function App() {
  const [ready, setReady] = useState(false);
  const [role, setRole] = useState<Role>(null);
  const [tab, setTab] = useState("post");
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [bizApps, setBizApps] = useState<BizApp[]>([]);
  const [workerApps, setWorkerApps] = useState<WorkerApp[]>([]);
  const [profile, setProfile] = useState<Worker>(DEFAULT_PROFILE);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [verified, setVerified] = useState<string[]>([]);
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [biz, setBiz] = useState<BizProfile>(DEFAULT_BIZ);

  useEffect(() => {
    const r = load<Role>("role", null);
    setRole(r);
    setTab(r === "worker" ? "profile" : "post");
    setWorkers(load("workers", SEED_WORKERS));
    const j = load<Job[]>("jobs", SEED_JOBS);
    setJobs(j);
    setActiveJobId(load("activeJob", j[0]?.id ?? null));
    setBizApps(load("bizApps", []));
    setWorkerApps(load("workerApps", []));
    setProfile(load("profile", { ...DEFAULT_PROFILE, name: "Amina N.", skills: ["Customer service", "Cash handling", "Sales"] }));
    setVerified(load("verified", []));
    setRatings(load("ratings", SEED_RATINGS));
    setBiz(load("bizProfile", DEFAULT_BIZ));
    setReady(true);
  }, []);

  useEffect(() => { if (ready) save("role", role); }, [role, ready]);
  useEffect(() => { if (ready) save("workers", workers); }, [workers, ready]);
  useEffect(() => { if (ready) save("jobs", jobs); }, [jobs, ready]);
  useEffect(() => { if (ready) save("activeJob", activeJobId); }, [activeJobId, ready]);
  useEffect(() => { if (ready) save("bizApps", bizApps); }, [bizApps, ready]);
  useEffect(() => { if (ready) save("workerApps", workerApps); }, [workerApps, ready]);
  useEffect(() => { if (ready) save("verified", verified); }, [verified, ready]);
  useEffect(() => { if (ready) save("ratings", ratings); }, [ratings, ready]);

  const addRating = (target: Rating["target"], name: string, stars: number, text: string) =>
    setRatings((r) => [{ id: crypto.randomUUID(), target, name, stars, text, at: Date.now() }, ...r]);

  const pick = (r: Role) => { setRole(r); setTab(r === "worker" ? "profile" : "post"); };
  const tabs = role === "business"
    ? [["post", "Post a Job"], ["matches", "Matches"], ["applied", "Applied"], ["bizprofile", "Profile"]]
    : [["profile", "Profile"], ["jobs", "Jobs"], ["apps", "Applications"]];

  return (
    <div className="min-h-screen bg-background font-sans text-foreground">
      <header className="sticky top-0 z-20 border-b bg-card/90 backdrop-blur">
        <div className="mx-auto flex max-w-[720px] items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-primary text-sm font-extrabold text-primary-foreground">Q</span>
            <span className="font-bold">QuickShift <span className="text-primary">Uganda</span></span>
            <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold tracking-wider text-accent-foreground">DEMO</span>
          </div>
          {role && (
            <button onClick={() => setRole(null)} className="min-h-11 px-2 text-sm font-medium text-primary underline-offset-4 hover:underline">
              Switch role
            </button>
          )}
        </div>
        {role && (
          <nav className="mx-auto hidden max-w-[720px] gap-2 px-4 pb-3 sm:flex">
            {tabs.map(([k, l]) => (
              <button key={k} onClick={() => setTab(k!)}
                className={`press min-h-11 rounded-full px-5 text-sm font-semibold ${tab === k ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}>
                {l}
              </button>
            ))}
          </nav>
        )}
      </header>

      <main key={role + tab} className="fade-in mx-auto max-w-[720px] px-4 pb-28 pt-5 sm:pb-10">
        {!ready ? null : !role ? <RoleSelect onPick={pick} /> :
          role === "business" ? (
            tab === "post" ? <PostJob onPost={(j) => { setJobs([j, ...jobs]); setActiveJobId(j.id); setTab("matches"); }} /> :
            tab === "matches" ? <Matches job={jobs.find((j) => j.id === activeJobId) ?? jobs[0]} jobs={jobs} setActive={setActiveJobId} workers={workers}
              verified={verified} ratings={ratings}
              invited={bizApps} onInvite={(w, j) => {
                if (bizApps.some((a) => a.workerId === w.id && a.jobId === j.id)) { toast("Already invited"); return; }
                setBizApps([{ id: crypto.randomUUID(), jobId: j.id, jobTitle: j.title, workerId: w.id, workerName: w.name, at: Date.now() }, ...bizApps]);
                toast.success(`${w.name} invited to apply`);
              }} /> :
            tab === "applied" ? <BizApplied apps={bizApps}
              onComplete={(a) => { setBizApps(bizApps.map((x) => x.id === a.id ? { ...x, completed: true } : x)); toast.success("Shift completed — rate the worker"); }}
              onRate={(a, s, t) => { addRating("worker", a.workerName, s, t); setBizApps(bizApps.map((x) => x.id === a.id ? { ...x, rated: true } : x)); toast.success("Thanks for rating"); }} /> :
            <BizProfileView profile={biz} completed={bizApps.filter((a) => a.completed).length}
              onSave={(p) => { setBiz(p); save("bizProfile", p); toast.success("Business profile saved"); }} />
          ) : (
            tab === "profile" ? <Profile profile={profile} verified={verified.includes(profile.name)} rating={avgRating(ratings, "worker", profile.name)}
              onVerify={() => setVerified((v) => [...new Set([...v, profile.name])])}
              onSave={(p) => { setProfile(p); save("profile", p); toast.success("Profile saved"); }} /> :
            tab === "jobs" ? <WorkerJobs jobs={jobs} profile={profile} applied={workerApps} onApply={(j) => {
              if (workerApps.some((a) => a.jobId === j.id)) { toast("Already applied"); return; }
              setWorkerApps([{ id: crypto.randomUUID(), jobId: j.id, jobTitle: j.title, location: j.location, status: Math.random() > 0.5 ? "Shortlisted" : "Pending", at: Date.now() }, ...workerApps]);
              toast.success(`Applied to ${j.title}`);
            }} /> :
            <WorkerApps apps={workerApps} onRate={(a, s, t) => {
              addRating("business", a.jobTitle, s, t);
              setWorkerApps(workerApps.map((x) => x.id === a.id ? { ...x, rated: true } : x));
              toast.success("Thanks for your review");
            }} />
          )}
      </main>

      {role && (
        <nav className="fixed inset-x-0 bottom-0 z-20 border-t bg-card sm:hidden">
          <div className={`mx-auto grid max-w-[720px] ${tabs.length === 4 ? "grid-cols-4" : "grid-cols-3"}`}>
            {tabs.map(([k, l]) => (
              <button key={k} onClick={() => setTab(k!)}
                className={`press min-h-14 text-sm font-semibold ${tab === k ? "text-primary" : "text-muted-foreground"}`}>
                <span className={`mx-auto mb-1 block h-1 w-8 rounded-full ${tab === k ? "bg-primary" : "bg-transparent"}`} />
                {l}
              </button>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}

function RoleSelect({ onPick }: { onPick: (r: Role) => void }) {
  return (
    <div className="pt-6">
      <h1 className="text-3xl font-extrabold leading-tight">Short shifts.<br /><span className="text-primary">Right people.</span></h1>
      <p className="mt-2 text-muted-foreground">Casual work in Mbarara, matched by skills.</p>
      <div className="mt-8 grid gap-4">
        <button onClick={() => onPick("business")} className="press card-soft min-h-28 p-6 text-left">
          <div className="text-xl font-bold text-primary">I'm hiring →</div>
          <div className="text-sm text-muted-foreground">Post a shift and see ranked workers</div>
        </button>
        <button onClick={() => onPick("worker")} className="press min-h-28 rounded-2xl bg-primary p-6 text-left text-primary-foreground shadow-soft">
          <div className="text-xl font-bold">I'm looking for work →</div>
          <div className="text-sm opacity-80">Build your skill profile and apply</div>
        </button>
      </div>
    </div>
  );
}

function SkillPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Skills">
      {SKILLS.map((s) => {
        const on = value.includes(s);
        return (
          <button type="button" key={s} aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== s) : [...value, s])}
            className={`press min-h-11 rounded-full border px-4 text-sm font-medium ${on ? "border-primary bg-primary text-primary-foreground" : "bg-card text-foreground"}`}>
            {on ? "✓ " : ""}{s}
          </button>
        );
      })}
    </div>
  );
}

const inputCls = "mt-1 min-h-11 w-full rounded-xl border bg-card px-3 text-base";

function PostJob({ onPost }: { onPost: (j: Job) => void }) {
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState<string>(LOCATIONS[0]!);
  const [skills, setSkills] = useState<string[]>([]);
  const [description, setDescription] = useState("");
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3">
        {[["3.2M", "informal workers"], ["14 wks", "Agile build"], ["85%", "match threshold"]].map(([a, b]) => (
          <div key={b} className="card-soft p-3 text-center">
            <div className="text-lg font-extrabold text-primary">{a}</div>
            <div className="text-xs text-muted-foreground">{b}</div>
          </div>
        ))}
      </div>
      <form className="card-soft space-y-4 p-5" onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim()) { toast.error("Add a job title"); return; }
        if (!skills.length) { toast.error("Pick at least one skill"); return; }
        onPost({ id: crypto.randomUUID(), title: title.trim(), location, skills, description, createdAt: Date.now() });
      }}>
        <h2 className="text-xl font-bold">Post a shift</h2>
        <label className="block text-sm font-semibold">Job title
          <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Weekend cashier" />
        </label>
        <label className="block text-sm font-semibold">Location
          <select className={inputCls} value={location} onChange={(e) => setLocation(e.target.value)}>
            {LOCATIONS.map((l) => <option key={l}>{l}</option>)}
          </select>
        </label>
        <div className="text-sm font-semibold">Required skills<div className="mt-2"><SkillPicker value={skills} onChange={setSkills} /></div></div>
        <label className="block text-sm font-semibold">Short description
          <textarea className={`${inputCls} min-h-20 py-2`} value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>
        <button className="press min-h-12 w-full rounded-full bg-primary font-bold text-primary-foreground">Find matching workers →</button>
      </form>
    </div>
  );
}

function Badge({ pct }: { pct: number }) {
  const cls = pct >= 70 ? "bg-primary text-primary-foreground" : pct >= 40 ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground";
  return <span className={`pulse-once rounded-full px-3 py-1 text-sm font-extrabold ${cls}`}>{pct}%</span>;
}

function SkillDiff({ have, need }: { have: string[]; need: string[] }) {
  return (
    <div className="mt-3 flex flex-wrap gap-1.5">
      {need.filter((s) => have.includes(s)).map((s) => <span key={s} className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-secondary-foreground">✓ {s}</span>)}
      {need.filter((s) => !have.includes(s)).map((s) => <span key={s} className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-semibold text-accent-foreground">+ {s}</span>)}
    </div>
  );
}

function useShimmer(dep: unknown) {
  const [loading, setLoading] = useState(true);
  useEffect(() => { setLoading(true); const t = setTimeout(() => setLoading(false), 300); return () => clearTimeout(t); }, [dep]);
  return loading;
}
const Shimmer = () => <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="shimmer h-28 rounded-2xl" />)}</div>;

function Formula({ text }: { text: string }) {
  return (
    <div className="card-soft p-4">
      <p className="text-sm text-muted-foreground">{text}</p>
      <code className="mt-2 inline-block rounded-full bg-secondary px-3 py-1 font-mono text-xs text-secondary-foreground">similarity = (A · B) / (‖A‖ × ‖B‖)</code>
    </div>
  );
}

function Matches({ job, jobs, setActive, workers, invited, onInvite, verified, ratings }: {
  job: Job | undefined; jobs: Job[]; setActive: (id: string) => void; workers: Worker[]; invited: BizApp[]; onInvite: (w: Worker, j: Job) => void;
  verified: string[]; ratings: Rating[];
}) {
  const [viewing, setViewing] = useState<string | null>(null);
  const ranked = useMemo(() => job ? workers.map((w) => ({ w, pct: matchScore(w.skills, w.location, job.skills, job.location) })).sort((a, b) => b.pct - a.pct) : [], [job, workers]);
  const loading = useShimmer(job?.id);
  if (!job) return <Empty text="No jobs yet. Post one to see matches." />;
  return (
    <div className="space-y-4">
      <Formula text="Ranked by cosine similarity of skill vectors (+8 pts same location)." />
      <label className="block text-sm font-semibold">Job
        <select className={inputCls} value={job.id} onChange={(e) => setActive(e.target.value)}>
          {jobs.map((j) => <option key={j.id} value={j.id}>{j.title} · {j.location}</option>)}
        </select>
      </label>
      {loading ? <Shimmer /> : ranked.map(({ w, pct }, i) => {
        const done = invited.some((a) => a.workerId === w.id && a.jobId === job.id);
        return (
          <div key={w.id} className="card-soft fade-in p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-1.5 font-bold"><span className="text-muted-foreground">#{i + 1}</span> {w.name}
                  {verified.includes(w.name) && <Verified />}</div>
                <div className="text-sm text-muted-foreground">📍 {w.location} <Stars r={avgRating(ratings, "worker", w.name)} /></div>
              </div>
              <Badge pct={pct} />
            </div>
            <SkillDiff have={w.skills} need={job.skills} />
            {viewing === w.id && <p className="mt-3 rounded-xl bg-muted p-3 text-sm">All skills: {w.skills.join(", ")}</p>}
            <div className="mt-4 flex gap-2">
              <button disabled={done} onClick={() => onInvite(w, job)} className="press min-h-11 flex-1 rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground disabled:opacity-50">
                {done ? "Invited ✓" : "Invite to apply"}
              </button>
              <button onClick={() => setViewing(viewing === w.id ? null : w.id)} className="press min-h-11 rounded-full border px-4 text-sm font-semibold">
                {viewing === w.id ? "Hide" : "View profile"}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

const fmt = (t: number) => new Date(t).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
const Empty = ({ text }: { text: string }) => <div className="card-soft p-8 text-center text-muted-foreground">{text}</div>;

function BizApplied({ apps, onComplete, onRate }: { apps: BizApp[]; onComplete: (a: BizApp) => void; onRate: (a: BizApp, s: number, t: string) => void }) {
  const [rating, setRating] = useState<BizApp | null>(null);
  if (!apps.length) return <Empty text="No applications yet. Post a job and tap Invite to apply." />;
  return (
    <div className="space-y-3">
      {apps.map((a) => (
        <div key={a.id} className="card-soft fade-in p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="font-bold">{a.workerName}</div>
              <div className="text-sm">{a.jobTitle}</div>
              <div className="text-xs text-muted-foreground">Invited {fmt(a.at)}</div>
            </div>
            {a.completed && <span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold text-secondary-foreground">Completed</span>}
          </div>
          {!a.completed ? (
            <button onClick={() => onComplete(a)} className="press mt-3 min-h-11 w-full rounded-full bg-primary text-sm font-bold text-primary-foreground">Mark as Completed</button>
          ) : (
            <button disabled={a.rated} onClick={() => setRating(a)} className="press mt-3 min-h-11 w-full rounded-full border text-sm font-semibold disabled:opacity-50">
              {a.rated ? "Rated ✓" : "⭐ Rate Worker"}
            </button>
          )}
        </div>
      ))}
      {rating && <RateModal title={`Rate ${rating.workerName}`} onClose={() => setRating(null)}
        onSubmit={(s, t) => { onRate(rating, s, t); setRating(null); }} />}
    </div>
  );
}

function Profile({ profile, onSave, verified, onVerify, rating }: {
  profile: Worker; onSave: (p: Worker) => void; verified: boolean; onVerify: () => void; rating: { avg: number; count: number } | null;
}) {
  const [p, setP] = useState(profile);
  const [sending, setSending] = useState(false);
  return (
    <div className="space-y-5">
      <form className="card-soft space-y-4 p-5" onSubmit={(e) => { e.preventDefault(); onSave(p); }}>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-xl font-bold">My profile</h2>
          {verified && <span className="fade-in rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground">✓ Verified Worker</span>}
          <Stars r={rating} />
        </div>
        <label className="block text-sm font-semibold">Name
          <input className={inputCls} value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} />
        </label>
        <label className="block text-sm font-semibold">Location
          <select className={inputCls} value={p.location} onChange={(e) => setP({ ...p, location: e.target.value })}>
            {LOCATIONS.map((l) => <option key={l}>{l}</option>)}
          </select>
        </label>
        <div className="text-sm font-semibold">My skills<div className="mt-2"><SkillPicker value={p.skills} onChange={(s) => setP({ ...p, skills: s })} /></div></div>
        <div className="rounded-xl bg-muted p-3">
          <div className="text-xs font-semibold text-muted-foreground">Your skill vector</div>
          <code className="mt-1 block font-mono text-xs">[{SKILLS.map((s) => (p.skills.includes(s) ? 1 : 0)).join(", ")}]</code>
          <div className="mt-1 text-xs text-muted-foreground">{p.skills.length ? p.skills.join(" · ") : "No skills selected"}</div>
        </div>
        <div className="rounded-xl border p-3">
          <div className="text-sm font-semibold">Verify identity</div>
          <p className="text-xs text-muted-foreground">Verified workers get a trust badge businesses can see.</p>
          <button type="button" disabled={verified || sending} onClick={() => {
            setSending(true);
            setTimeout(() => { setSending(false); onVerify(); toast.success("Phone verified"); }, 1500);
          }} className="press mt-2 min-h-11 w-full rounded-full border border-primary text-sm font-bold text-primary disabled:opacity-60">
            {verified ? "✓ Phone verified" : sending ? "Sending OTP…" : "Verify Phone Number"}
          </button>
        </div>
        <button className="press min-h-12 w-full rounded-full bg-primary font-bold text-primary-foreground">Save profile</button>
      </form>
      <p className="text-center text-xs text-muted-foreground">Built with: Flutter · Firebase · Python · scikit-learn</p>
    </div>
  );
}

function WorkerJobs({ jobs, profile, applied, onApply }: { jobs: Job[]; profile: Worker; applied: WorkerApp[]; onApply: (j: Job) => void }) {
  const loading = useShimmer(profile.skills.join());
  const ranked = jobs.map((j) => ({ j, pct: matchScore(profile.skills, profile.location, j.skills, j.location) })).sort((a, b) => b.pct - a.pct);
  if (!profile.skills.length) return <Empty text="Add skills to your profile to see matching jobs." />;
  return (
    <div className="space-y-4">
      <Formula text="Jobs ranked by cosine similarity to your skills." />
      {loading ? <Shimmer /> : ranked.map(({ j, pct }) => {
        const done = applied.some((a) => a.jobId === j.id);
        return (
          <div key={j.id} className="card-soft fade-in p-4">
            <div className="flex items-start justify-between gap-2">
              <div><div className="font-bold">{j.title}</div><div className="text-sm text-muted-foreground">📍 {j.location}</div></div>
              <Badge pct={pct} />
            </div>
            {j.description && <p className="mt-2 text-sm">{j.description}</p>}
            <SkillDiff have={profile.skills} need={j.skills} />
            <button disabled={done} onClick={() => onApply(j)} className="press mt-4 min-h-11 w-full rounded-full bg-primary text-sm font-bold text-primary-foreground disabled:opacity-50">
              {done ? "Applied ✓" : "Apply"}
            </button>
          </div>
        );
      })}
    </div>
  );
}

function WorkerApps({ apps, onRate }: { apps: WorkerApp[]; onRate: (a: WorkerApp, stars: number, text: string) => void }) {
  const [rating, setRating] = useState<WorkerApp | null>(null);
  if (!apps.length) return <Empty text="You haven't applied yet. Browse Jobs and tap Apply." />;
  return (
    <div className="space-y-3">
      {apps.map((a) => (
        <div key={a.id} className="card-soft fade-in p-4">
          <div className="flex items-center justify-between gap-2">
            <div><div className="font-bold">{a.jobTitle}</div><div className="text-xs text-muted-foreground">{a.location} · {fmt(a.at)}</div></div>
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${a.status === "Shortlisted" ? "bg-primary text-primary-foreground" : "bg-accent-soft text-accent-foreground"}`}>{a.status}</span>
          </div>
          <button disabled={a.rated} onClick={() => setRating(a)} className="press mt-3 min-h-11 w-full rounded-full border text-sm font-semibold disabled:opacity-50">
            {a.rated ? "Rated ✓" : "⭐ Rate Job"}
          </button>
        </div>
      ))}
      {rating && <RateModal title={`Rate the business for "${rating.jobTitle}"`} onClose={() => setRating(null)}
        onSubmit={(s, t) => { onRate(rating, s, t); setRating(null); }} />}
    </div>
  );
}

function RateModal({ title, onClose, onSubmit }: { title: string; onClose: () => void; onSubmit: (stars: number, text: string) => void }) {
  const [stars, setStars] = useState(0);
  const [text, setText] = useState("");
  return (
    <div className="fade-in fixed inset-0 z-50 grid place-items-center bg-foreground/40 p-4" onClick={onClose}>
      <div role="dialog" aria-label={title} className="card-soft w-full max-w-sm space-y-4 bg-card p-5" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-bold">{title}</h3>
        <div className="flex justify-center gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" aria-label={`${n} stars`} onClick={() => setStars(n)}
              className={`press min-h-11 min-w-11 text-3xl ${n <= stars ? "text-accent" : "text-muted-foreground/40"}`}>★</button>
          ))}
        </div>
        <textarea className={`${inputCls} min-h-20 py-2`} maxLength={200} placeholder="Short review (optional)" value={text} onChange={(e) => setText(e.target.value)} />
        <div className="flex gap-2">
          <button onClick={onClose} className="press min-h-11 flex-1 rounded-full border text-sm font-semibold">Cancel</button>
          <button disabled={!stars} onClick={() => onSubmit(stars, text.trim())} className="press min-h-11 flex-1 rounded-full bg-primary text-sm font-bold text-primary-foreground disabled:opacity-50">Submit</button>
        </div>
      </div>
    </div>
  );
}

const Stars = ({ r }: { r: { avg: number; count: number } | null }) =>
  r ? <span className="text-xs font-semibold text-muted-foreground">⭐ {r.avg} <span className="font-normal">({r.count})</span></span> : null;
const Verified = () => <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground">✓ Verified</span>;

function BizProfileView({ profile, onSave, completed }: { profile: BizProfile; onSave: (p: BizProfile) => void; completed: number }) {
  const [p, setP] = useState(profile);
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        {[["12", "Total shifts posted"], [String(completed), "Shifts completed"]].map(([a, b]) => (
          <div key={b} className="card-soft p-3 text-center">
            <div className="text-lg font-extrabold text-primary">{a}</div>
            <div className="text-xs text-muted-foreground">{b}</div>
          </div>
        ))}
      </div>
      <form className="card-soft space-y-4 p-5" onSubmit={(e) => { e.preventDefault(); onSave(p); }}>
        <h2 className="text-xl font-bold">Business profile</h2>
        <label className="block text-sm font-semibold">Business name
          <input className={inputCls} value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} />
        </label>
        <label className="block text-sm font-semibold">Location
          <select className={inputCls} value={p.location} onChange={(e) => setP({ ...p, location: e.target.value })}>
            {LOCATIONS.map((l) => <option key={l}>{l}</option>)}
          </select>
        </label>
        <label className="block text-sm font-semibold">About
          <textarea className={`${inputCls} min-h-24 py-2`} maxLength={300} value={p.about} onChange={(e) => setP({ ...p, about: e.target.value })} />
        </label>
        <button className="press min-h-12 w-full rounded-full bg-primary font-bold text-primary-foreground">Save profile</button>
      </form>
    </div>
  );
}
