export const SKILLS = [
  "Customer service", "Cash handling", "Stock taking", "Cleaning", "Cooking",
  "Delivery", "Driving", "Sales", "Inventory", "Barista", "Security", "Farming",
] as const;

export const LOCATIONS = ["Mbarara Central", "Kakoba", "Nyamitanga", "Ruti"];

export type Worker = { id: string; name: string; location: string; skills: string[]; avatar?: string | undefined };
export type Job = { id: string; title: string; location: string; skills: string[]; description: string; createdAt: number; shiftDate?: string | undefined; startTime?: string | undefined; endTime?: string | undefined; payUgx?: number | undefined };
export type ApplicationStatus = "Invited" | "Pending" | "Shortlisted" | "Completed";
export type BizApp = { id: string; jobId: string; jobTitle: string; workerId: string; workerName: string; at: number; location?: string; businessName?: string; status?: ApplicationStatus; completed?: boolean; rated?: boolean; businessRated?: boolean };
export type WorkerApp = { id: string; jobId: string; jobTitle: string; location: string; status: ApplicationStatus; at: number; rated?: boolean; businessName?: string };

export const SEED_WORKERS: Worker[] = [
  { id: "w1", name: "Amina N.", location: "Mbarara Central", skills: ["Customer service", "Cash handling", "Sales"] },
  { id: "w2", name: "Brian K.", location: "Kakoba", skills: ["Delivery", "Driving", "Stock taking"] },
  { id: "w3", name: "Grace T.", location: "Mbarara Central", skills: ["Cooking", "Customer service", "Cleaning"] },
  { id: "w4", name: "Peter M.", location: "Ruti", skills: ["Security", "Delivery", "Farming"] },
  { id: "w5", name: "Sarah A.", location: "Nyamitanga", skills: ["Inventory", "Stock taking", "Cash handling"] },
  { id: "w6", name: "Joshua B.", location: "Kakoba", skills: ["Barista", "Customer service", "Sales"] },
  { id: "w7", name: "Diana K.", location: "Mbarara Central", skills: ["Cleaning", "Cooking", "Customer service"] },
  { id: "w8", name: "Eric S.", location: "Ruti", skills: ["Driving", "Delivery", "Inventory"] },
];

export const SEED_JOBS: Job[] = [
  { id: "j1", title: "Weekend cashier – supermarket", location: "Mbarara Central", skills: ["Cash handling", "Customer service"], description: "Sat–Sun, 8am–4pm.", createdAt: 1 },
  { id: "j2", title: "Boda delivery rider", location: "Kakoba", skills: ["Delivery", "Driving"], description: "Lunch-hour food deliveries.", createdAt: 2 },
  { id: "j3", title: "Stock count helper", location: "Nyamitanga", skills: ["Stock taking", "Inventory"], description: "One-day end-of-month count.", createdAt: 3 },
  { id: "j4", title: "Café barista shift", location: "Mbarara Central", skills: ["Barista", "Customer service", "Cash handling"], description: "Morning rush, 6am–12pm.", createdAt: 4 },
];

export const vectorize = (skills: string[]) => SKILLS.map((s) => (skills.includes(s) ? 1 : 0));

export function cosine(a: number[], b: number[]) {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { const x = a[i] ?? 0, y = b[i] ?? 0; dot += x * y; na += x * x; nb += y * y; }
  if (!na || !nb) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

/** Returns match percentage 0–100 (cosine + 0.08 location bonus, clamped to 1). */
export function matchScore(workerSkills: string[], workerLoc: string, jobSkills: string[], jobLoc: string) {
  let s = cosine(vectorize(workerSkills), vectorize(jobSkills));
  if (workerLoc === jobLoc) s += 0.08;
  return Math.round(Math.min(1, s) * 100);
}

export type Rating = { id: string; target: "worker" | "business"; targetId?: string; name: string; stars: number; text: string; at: number };
export type BizProfile = { name: string; location: string; about: string; avatar?: string | undefined };

export const SEED_RATINGS: Rating[] = [
  { id: "r1", target: "worker", name: "Amina N.", stars: 5, text: "Punctual and friendly.", at: 1 },
  { id: "r2", target: "worker", name: "Amina N.", stars: 5, text: "Great with customers.", at: 2 },
  { id: "r3", target: "worker", name: "Amina N.", stars: 4, text: "Reliable.", at: 3 },
  { id: "r4", target: "worker", name: "Brian K.", stars: 4, text: "Fast deliveries.", at: 4 },
];

/** Average stars (1 decimal) for a name/target, or null if no ratings. */
export function avgRating(ratings: Rating[], target: Rating["target"], name: string, targetId?: string) {
  const r = ratings.filter((x) => x.target === target && (x.targetId && targetId ? x.targetId === targetId : x.name === name));
  if (!r.length) return null;
  return { avg: Math.round((r.reduce((s, x) => s + x.stars, 0) / r.length) * 10) / 10, count: r.length };
}

export function load<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem("qs_" + key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
}
export function save(key: string, v: unknown) { localStorage.setItem("qs_" + key, JSON.stringify(v)); }

export function applyToJob(apps: BizApp[], job: Job, worker: Worker, businessName: string): BizApp[] {
  const existing = apps.find((a) => a.jobId === job.id && a.workerId === worker.id);
  if (existing) return apps.map((a) => a.id === existing.id && a.status === "Invited" ? { ...a, status: "Pending" } : a);
  return [{ id: crypto.randomUUID(), jobId: job.id, jobTitle: job.title, location: job.location, workerId: worker.id, workerName: worker.name, businessName, status: "Pending", at: Date.now() }, ...apps];
}

export function transitionApplication(apps: BizApp[], id: string, next: "Shortlisted" | "Completed"): BizApp[] {
  return apps.map((a) => {
    if (a.id !== id) return a;
    const status = a.completed ? "Completed" : a.status ?? "Invited";
    if (next === "Shortlisted" && status === "Pending") return { ...a, status: next };
    if (next === "Completed" && status === "Shortlisted") return { ...a, status: next, completed: true };
    return a;
  });
}

export function canRate(app: BizApp, target: Rating["target"]) {
  return (app.completed === true || app.status === "Completed") && !(target === "worker" ? app.rated : app.businessRated);
}

export type Reminder = { id: string; text: string };
/** Workers: upcoming (shortlisted) shifts and open invitations. Businesses: shortlisted shifts awaiting completion and completed shifts awaiting a review. */
export function reminders(apps: BizApp[], role: "worker" | "business"): Reminder[] {
  const out: Reminder[] = [];
  for (const a of apps) {
    const status = a.completed ? "Completed" : a.status ?? "Invited";
    if (role === "worker") {
      if (status === "Shortlisted") out.push({ id: a.id, text: `Upcoming shift: ${a.jobTitle} — you're shortlisted, be ready to start.` });
      else if (status === "Invited") out.push({ id: a.id, text: `${a.businessName ?? "A business"} invited you to "${a.jobTitle}". Respond in Applications.` });
    } else {
      if (status === "Shortlisted") out.push({ id: a.id, text: `${a.workerName}'s shift "${a.jobTitle}" needs to be marked as completed.` });
      else if (status === "Completed" && !a.rated) out.push({ id: a.id, text: `Review ${a.workerName} for "${a.jobTitle}".` });
    }
  }
  return out;
}

export const formatUGX = (n: number) => "UGX " + n.toLocaleString("en-UG");
export function shiftSummary(j: Pick<Job, "shiftDate" | "startTime" | "endTime" | "payUgx">) {
  const parts: string[] = [];
  if (j.shiftDate) parts.push(new Date(j.shiftDate + "T00:00:00").toLocaleDateString("en-UG", { weekday: "short", day: "numeric", month: "short" }));
  if (j.startTime) parts.push(j.endTime ? `${j.startTime}–${j.endTime}` : j.startTime);
  if (j.payUgx) parts.push(formatUGX(j.payUgx));
  return parts.join(" · ");
}
