import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { LoaderCircle, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { SKILLS, LOCATIONS, matchScore, avgRating, type Worker, type Job, type BizApp, type WorkerApp, type Rating, type BizProfile } from "@/lib/quickshift";

export function SkillPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Skills">
      {SKILLS.map((s) => {
        const on = value.includes(s);
        return (
          <Button variant="ghost" type="button" key={s} aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== s) : [...value, s])}
            className={`press min-h-11 rounded-full border px-4 text-sm font-medium ${on ? "border-primary bg-primary text-primary-foreground" : "bg-card text-foreground"}`}>
            {on ? "✓ " : ""}{s}
          </Button>
        );
      })}
    </div>
  );
}

export const inputCls = "mt-1 min-h-11 w-full rounded-lg border bg-card px-3 text-base font-normal transition-colors focus:border-primary";

export function PostJob({ onPost }: { onPost: (j: Job) => void }) {
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState<string>(LOCATIONS[0] ?? "Mbarara Central");
  const [skills, setSkills] = useState<string[]>([]);
  const [description, setDescription] = useState("");
  return (
    <div className="space-y-5">
      <div><p className="text-xs font-semibold uppercase text-primary">Business workspace</p><h1 className="mt-1 text-2xl font-bold">Your next shift starts here</h1></div>
      <form className="space-y-5" onSubmit={(e) => {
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
        <Button variant="ghost" className="press min-h-12 w-full rounded-full bg-primary font-bold text-primary-foreground">Find matching workers →</Button>
      </form>
    </div>
  );
}

export function Badge({ pct }: { pct: number }) {
  const cls = pct >= 70 ? "bg-primary text-primary-foreground" : pct >= 40 ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground";
  return <span className={`pulse-once rounded-full px-3 py-1 text-sm font-extrabold ${cls}`}>{pct}%</span>;
}

export function SkillDiff({ have, need }: { have: string[]; need: string[] }) {
  return (
    <div className="mt-3 flex flex-wrap gap-1.5">
      {need.filter((s) => have.includes(s)).map((s) => <span key={s} className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-secondary-foreground">✓ {s}</span>)}
      {need.filter((s) => !have.includes(s)).map((s) => <span key={s} className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-semibold text-accent-foreground">+ {s}</span>)}
    </div>
  );
}

export function useShimmer(dep: unknown) {
  const [loading, setLoading] = useState(true);
  useEffect(() => { setLoading(true); const t = setTimeout(() => setLoading(false), 300); return () => clearTimeout(t); }, [dep]);
  return loading;
}
export const Shimmer = () => <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="shimmer h-28 rounded-lg" />)}</div>;

export function Formula({ text }: { text: string }) {
  return (
    <div className="border-b pb-4">
      <p className="text-sm text-muted-foreground">{text}</p>
      <code className="mt-2 inline-block rounded-full bg-secondary px-3 py-1 font-mono text-xs text-secondary-foreground">similarity = (A · B) / (‖A‖ × ‖B‖)</code>
    </div>
  );
}

export function Matches({ job, jobs, setActive, workers, invited, onInvite, verified, ratings }: {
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
                  {verified.includes(w.id) && <Verified />}</div>
                <div className="text-sm text-muted-foreground">{w.location} <Stars r={avgRating(ratings, "worker", w.name, w.id)} /></div>
              </div>
              <Badge pct={pct} />
            </div>
            <SkillDiff have={w.skills} need={job.skills} />
            {viewing === w.id && <p className="mt-3 rounded-lg bg-muted p-3 text-sm">All skills: {w.skills.join(", ")}</p>}
            <div className="mt-4 flex gap-2">
              <Button variant="ghost" disabled={done} onClick={() => onInvite(w, job)} className="press min-h-11 flex-1 rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground disabled:opacity-50">
                {done ? "Invited ✓" : "Invite to apply"}
              </Button>
              <Button variant="ghost" onClick={() => setViewing(viewing === w.id ? null : w.id)} className="press min-h-11 rounded-full border px-4 text-sm font-semibold">
                {viewing === w.id ? "Hide" : "View profile"}
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export const fmt = (t: number) => new Date(t).toLocaleString("en-UG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Kampala" });
export const Empty = ({ text }: { text: string }) => <div className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">{text}</div>;

export function BizApplied({ apps, onShortlist, onComplete, onRate }: { apps: BizApp[]; onShortlist: (a: BizApp) => void; onComplete: (a: BizApp) => void; onRate: (a: BizApp, s: number, t: string) => void }) {
  const [rating, setRating] = useState<BizApp | null>(null);
  if (!apps.length) return <Empty text="No applications yet. Your worker invitations and incoming applications will appear here." />;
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
          {a.status === "Invited" || !a.status && !a.completed ? <p className="mt-3 text-sm text-muted-foreground">Invitation sent · awaiting worker response</p> : a.status === "Pending" ? <Button variant="ghost" onClick={() => onShortlist(a)} className="mt-3 min-h-11 w-full">Shortlist worker</Button> : !a.completed ? (
            <Button variant="ghost" onClick={() => onComplete(a)} className="press mt-3 min-h-11 w-full rounded-full bg-primary text-sm font-bold text-primary-foreground">Mark as Completed</Button>
          ) : (
            <Button variant="ghost" disabled={a.rated} onClick={() => setRating(a)} className="press mt-3 min-h-11 w-full rounded-full border text-sm font-semibold disabled:opacity-50">
              {a.rated ? "Rated ✓" : "Rate Worker"}
            </Button>
          )}
        </div>
      ))}
      {rating && <RateModal title={`Rate ${rating.workerName}`} onClose={() => setRating(null)}
        onSubmit={(s, t) => { onRate(rating, s, t); setRating(null); }} />}
    </div>
  );
}

export function Profile({ profile, onSave, verified, onVerify, rating }: {
  profile: Worker; onSave: (p: Worker) => void; verified: boolean; onVerify: () => void; rating: { avg: number; count: number } | null;
}) {
  const [p, setP] = useState(profile);
  const [sending, setSending] = useState(false);
  useEffect(() => {
    if (!sending) return;
    const timer = setTimeout(() => { setSending(false); onVerify(); toast.success("Phone verification complete"); }, 1500);
    return () => clearTimeout(timer);
  }, [sending]);
  return (
    <div className="space-y-5">
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); if (!p.name.trim()) { toast.error("Please enter a name"); return; } onSave({ ...p, name: p.name.trim() }); }}>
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
        <div className="rounded-lg bg-muted p-3">
          <div className="text-xs font-semibold text-muted-foreground">Your skill vector</div>
          <code className="mt-1 block font-mono text-xs">[{SKILLS.map((s) => (p.skills.includes(s) ? 1 : 0)).join(", ")}]</code>
          <div className="mt-1 text-xs text-muted-foreground">{p.skills.length ? p.skills.join(" · ") : "No skills selected"}</div>
        </div>
        <div className="rounded-lg border p-3">
          <div className="text-sm font-semibold">Verify identity</div>
          <p className="text-xs text-muted-foreground">Verification · no SMS will be sent.</p>
          <Button variant="ghost" type="button" disabled={verified || sending} onClick={() => {
            if (p.name !== profile.name) { toast.error("Save your profile before verifying"); return; }
            setSending(true);
          }} className="press mt-2 min-h-11 w-full rounded-full border border-primary text-sm font-bold text-primary disabled:opacity-60">
            {sending && <LoaderCircle className="animate-spin" />}{verified ? "✓ Phone verified" : sending ? "Sending OTP…" : "Verify Phone Number"}
          </Button>
        </div>
        <Button variant="ghost" className="press min-h-12 w-full rounded-full bg-primary font-bold text-primary-foreground">Save profile</Button>
      </form>

    </div>
  );
}

export function WorkerJobs({ jobs, profile, applied, onApply }: { jobs: Job[]; profile: Worker; applied: WorkerApp[]; onApply: (j: Job) => void }) {
  const loading = useShimmer(profile.skills.join());
  const ranked = jobs.map((j) => ({ j, pct: matchScore(profile.skills, profile.location, j.skills, j.location) })).sort((a, b) => b.pct - a.pct);
  if (!jobs.length) return <Empty text="No shifts available yet." />;
  if (!profile.skills.length) return <Empty text="Add skills to your profile to see matching jobs." />;
  return (
    <div className="space-y-4">
      <div><h1 className="text-2xl font-bold">Shifts for you</h1><p className="mt-1 text-sm text-muted-foreground">{ranked.length} local opportunities · best matches first</p></div>
      {loading ? <Shimmer /> : ranked.map(({ j, pct }) => {
        const done = applied.some((a) => a.jobId === j.id && a.status !== "Invited");
        return (
          <div key={j.id} className="card-soft fade-in p-4">
            <div className="flex items-start justify-between gap-2">
              <div><div className="font-bold">{j.title}</div><div className="text-sm text-muted-foreground">{j.location}</div></div>
              <Badge pct={pct} />
            </div>
            {j.description && <p className="mt-2 text-sm">{j.description}</p>}
            <SkillDiff have={profile.skills} need={j.skills} />
            <Button variant="ghost" disabled={done} onClick={() => onApply(j)} className="press mt-4 min-h-11 w-full rounded-full bg-primary text-sm font-bold text-primary-foreground disabled:opacity-50">
              {done ? "Applied ✓" : "Apply"}
            </Button>
          </div>
        );
      })}
    </div>
  );
}

export function WorkerApps({ apps, onAccept, onRate }: { apps: WorkerApp[]; onAccept: (a: WorkerApp) => void; onRate: (a: WorkerApp, stars: number, text: string) => void }) {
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
          {a.status === "Invited" && <Button variant="ghost" onClick={() => onAccept(a)} className="mt-3 min-h-11 w-full">Accept invitation</Button>}
          {a.status === "Completed" && <Button variant="ghost" disabled={a.rated} onClick={() => setRating(a)} className="press mt-3 min-h-11 w-full rounded-lg border text-sm font-semibold disabled:opacity-50">{a.rated ? "Rated ✓" : "Rate Business"}</Button>}
        </div>
      ))}
      {rating && <RateModal title={`Rate the business for "${rating.jobTitle}"`} onClose={() => setRating(null)}
        onSubmit={(s, t) => { onRate(rating, s, t); setRating(null); }} />}
    </div>
  );
}

export function RateModal({ title, onClose, onSubmit }: { title: string; onClose: () => void; onSubmit: (stars: number, text: string) => void }) {
  const [stars, setStars] = useState(0);
  const [text, setText] = useState("");
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-sm rounded-lg bg-card" aria-describedby="review-description">
        <DialogTitle className="pr-6">{title}</DialogTitle>
        <DialogDescription id="review-description">How was your completed shift?</DialogDescription>
        <div className="flex justify-center gap-1" role="group" aria-label="Star rating">
          {[1, 2, 3, 4, 5].map((n) => <Button variant="ghost" size="icon" key={n} aria-label={`${n} stars`} aria-pressed={stars === n} onClick={() => setStars(n)} className={`press h-11 w-11 ${n <= stars ? "text-accent" : "text-muted-foreground"}`}><Star className={`h-7 w-7 ${n <= stars ? "fill-current" : ""}`} /></Button>)}
        </div>
        <label className="text-sm font-semibold">Review (optional)<textarea className={`${inputCls} min-h-20 py-2`} maxLength={200} placeholder="Share your experience" value={text} onChange={(e) => setText(e.target.value)} /></label>
        <div className="flex gap-2">
          <Button variant="outline" onClick={onClose} className="min-h-11 flex-1">Cancel</Button>
          <Button disabled={!stars} onClick={() => onSubmit(stars, text.trim())} className="min-h-11 flex-1">Submit</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export const Stars = ({ r }: { r: { avg: number; count: number } | null }) =>
  r ? <span className="text-xs font-semibold text-muted-foreground">⭐ {r.avg} <span className="font-normal">({r.count})</span></span> : null;
export const Verified = () => <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground">✓ Verified</span>;

export function BizProfileView({ profile, onSave, completed, posted, rating }: { profile: BizProfile; onSave: (p: BizProfile) => void; completed: number; posted: number; rating: { avg: number; count: number } | null }) {
  const [p, setP] = useState(profile);
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        {[[String(posted), "Total shifts posted"], [String(completed), "Shifts completed"]].map(([a, b]) => (
          <div key={b} className="card-soft p-3 text-center">
            <div className="text-lg font-extrabold text-primary">{a}</div>
            <div className="text-xs text-muted-foreground">{b}</div>
          </div>
        ))}
      </div>
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); if (!p.name.trim()) { toast.error("Please enter a name"); return; } onSave({ ...p, name: p.name.trim() }); }}>
        <div className="flex flex-wrap items-center gap-3"><h2 className="text-xl font-bold">Business profile</h2><Stars r={rating} /></div>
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
        <Button variant="ghost" className="press min-h-12 w-full rounded-full bg-primary font-bold text-primary-foreground">Save profile</Button>
      </form>
    </div>
  );
}
