// QuickShift's matching and formatting rules for the phone. Mirrors src/lib/quickshift.ts on the website; no React Native imports.
export const SKILLS = [
  "Customer service", "Cash handling", "Stock taking", "Cleaning", "Cooking",
  "Delivery", "Driving", "Sales", "Inventory", "Barista", "Security", "Farming",
] as const;

export const LOCATIONS = ["Mbarara Central", "Kakoba", "Nyamitanga", "Ruti"] as const;

const vectorize = (skills: readonly string[]) => SKILLS.map((s) => (skills.includes(s) ? 1 : 0));

function cosine(a: number[], b: number[]) {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) {
    const x = a[i] ?? 0, y = b[i] ?? 0;
    dot += x * y; na += x * x; nb += y * y;
  }
  if (!na || !nb) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

/** Fit percentage 0–100: skill overlap plus 8 points for the same area, never above 100. */
export function matchScore(workerSkills: readonly string[], workerLoc: string | null, jobSkills: readonly string[], jobLoc: string | null) {
  let s = cosine(vectorize(workerSkills), vectorize(jobSkills));
  if (workerLoc && workerLoc === jobLoc) s += 0.08;
  return Math.round(Math.min(1, s) * 100);
}

type RatingLike = { target: string; targetId: string | null; stars: number };

export function avgRating(ratings: readonly RatingLike[], target: "worker" | "business", targetId: string) {
  const r = ratings.filter((x) => x.target === target && x.targetId === targetId);
  if (!r.length) return null;
  return { avg: Math.round((r.reduce((s, x) => s + x.stars, 0) / r.length) * 10) / 10, count: r.length };
}

export const formatUGX = (n: number) => "UGX " + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

type ShiftLike = { shiftDate: string | null; startTime: string | null; endTime: string | null; payUgx: number | null };

/** "Sat 2 Jan · 08:00–17:00 · UGX 30,000", leaving out what the shift does not state. */
export function shiftSummary(j: ShiftLike) {
  const parts: string[] = [];
  const m = j.shiftDate ? /^(\d{4})-(\d{2})-(\d{2})/.exec(j.shiftDate) : null;
  if (m) {
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    parts.push(`${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`);
  }
  const start = j.startTime?.slice(0, 5), end = j.endTime?.slice(0, 5);
  if (start) parts.push(end ? `${start}–${end}` : start);
  if (j.payUgx) parts.push(formatUGX(j.payUgx));
  return parts.join(" · ");
}

const pad = (n: number) => String(n).padStart(2, "0");
export const toDateString = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const toTimeString = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

type AppLike = { id: string; status: string; workerRated: boolean; businessRated: boolean };

/** Workers: shortlisted shifts and open invitations. Businesses: shifts to mark completed and workers to review. */
export function reminders<A extends AppLike>(apps: readonly A[], role: "worker" | "business", describe: (a: A) => { shift: string; other: string }) {
  const out: { id: string; text: string }[] = [];
  for (const a of apps) {
    const { shift, other } = describe(a);
    if (role === "worker") {
      if (a.status === "Shortlisted") out.push({ id: a.id, text: `Upcoming shift: ${shift}. You're shortlisted, be ready to start.` });
      else if (a.status === "Invited") out.push({ id: a.id, text: `${other} invited you to "${shift}".` });
      else if (a.status === "Completed" && !a.businessRated) out.push({ id: a.id, text: `Review ${other} for "${shift}".` });
    } else if (a.status === "Shortlisted") out.push({ id: a.id, text: `${other}'s shift "${shift}" needs to be marked as completed.` });
    else if (a.status === "Completed" && !a.workerRated) out.push({ id: a.id, text: `Review ${other} for "${shift}".` });
  }
  return out;
}
