// Schemas and row mappers for the operations the QuickShift phone app calls. No server imports here.
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod/v4";

import type { Database } from "@/integrations/supabase/types";

type Tables = Database["public"]["Tables"];
type ProfileRow = Pick<
  Tables["profiles"]["Row"],
  "id" | "full_name" | "location" | "about" | "skills" | "business_name" | "verified" | "avatar_url"
>;
type JobRow = Tables["jobs"]["Row"];
type ApplicationRow = Tables["applications"]["Row"];
type RatingRow = Tables["ratings"]["Row"];
type MessageRow = Pick<Tables["messages"]["Row"], "id" | "sender_id" | "body" | "created_at">;

export const PROFILE_COLUMNS = "id, full_name, location, about, skills, business_name, verified, avatar_url";
export const JOB_COLUMNS =
  "id, business_id, business_name, title, location, skills, description, created_at, shift_date, start_time, end_time, pay_ugx";
export const APPLICATION_COLUMNS = "id, job_id, worker_id, business_id, status, worker_rated, business_rated, created_at";
export const RATING_COLUMNS = "id, target, target_id, target_name, rater_id, stars, text, created_at, application_id";
export const MESSAGE_COLUMNS = "id, sender_id, body, created_at";

const timestamp = z.iso.datetime({ offset: true });

export const Role = z.enum(["worker", "business"]);
export const ApplicationStatus = z.enum(["Invited", "Pending", "Shortlisted", "Completed"]);

// Phone numbers stay out of every answer: other signed-in users read this list.
export const Person = z.object({
  id: z.uuid(),
  fullName: z.string(),
  businessName: z.string().nullable(),
  location: z.string().nullable(),
  about: z.string(),
  skills: z.array(z.string()),
  verified: z.boolean(),
  avatarUrl: z.string().nullable(),
});

export const Me = Person.extend({ role: Role.nullable() });

export const Job = z.object({
  id: z.uuid(),
  businessId: z.uuid().nullable(),
  businessName: z.string().nullable(),
  title: z.string(),
  location: z.string(),
  skills: z.array(z.string()),
  description: z.string(),
  createdAt: timestamp,
  shiftDate: z.string().nullable(),
  startTime: z.string().nullable(),
  endTime: z.string().nullable(),
  payUgx: z.number().nullable(),
});

export const Application = z.object({
  id: z.uuid(),
  jobId: z.uuid(),
  workerId: z.uuid(),
  businessId: z.uuid().nullable(),
  status: ApplicationStatus,
  workerRated: z.boolean(),
  businessRated: z.boolean(),
  createdAt: timestamp,
});

export const Rating = z.object({
  id: z.uuid(),
  target: Role,
  targetId: z.uuid().nullable(),
  targetName: z.string(),
  stars: z.number(),
  text: z.string(),
  createdAt: timestamp,
  applicationId: z.uuid().nullable(),
});

export const Message = z.object({ id: z.uuid(), senderId: z.uuid(), body: z.string(), createdAt: timestamp });

export const Workspace = z.object({
  me: Me,
  people: z.array(Person),
  jobs: z.array(Job),
  applications: z.array(Application),
  ratings: z.array(Rating),
  // People the caller blocked; the phone hides everything of theirs.
  blockedIds: z.array(z.uuid()),
});

const iso = (value: string) => new Date(value).toISOString();

export const toPerson = (row: ProfileRow, avatars: Map<string, string>) => ({
  id: row.id,
  fullName: row.full_name,
  businessName: row.business_name,
  location: row.location,
  about: row.about,
  skills: row.skills,
  verified: row.verified,
  avatarUrl: (row.avatar_url && avatars.get(row.avatar_url)) || null,
});

export const toJob = (row: Omit<JobRow, never>) => ({
  id: row.id,
  businessId: row.business_id,
  businessName: row.business_name,
  title: row.title,
  location: row.location,
  skills: row.skills,
  description: row.description,
  createdAt: iso(row.created_at),
  shiftDate: row.shift_date,
  startTime: row.start_time,
  endTime: row.end_time,
  payUgx: row.pay_ugx,
});

export const toApplication = (row: ApplicationRow) => ({
  id: row.id,
  jobId: row.job_id,
  workerId: row.worker_id,
  businessId: row.business_id,
  status: row.status as z.infer<typeof ApplicationStatus>,
  workerRated: row.worker_rated,
  businessRated: row.business_rated,
  createdAt: iso(row.created_at),
});

export const toRating = (row: RatingRow) => ({
  id: row.id,
  target: row.target as z.infer<typeof Role>,
  targetId: row.target_id,
  targetName: row.target_name,
  stars: row.stars,
  text: row.text,
  createdAt: iso(row.created_at),
  applicationId: row.application_id,
});

export const toMessage = (row: MessageRow) => ({
  id: row.id,
  senderId: row.sender_id,
  body: row.body,
  createdAt: iso(row.created_at),
});

/** Profile photos are private: each stored path becomes a link that works for one hour. */
export async function signAvatars(supabase: SupabaseClient<Database>, rows: { avatar_url: string | null }[]) {
  const paths = rows.map((r) => r.avatar_url).filter((p): p is string => !!p);
  const out = new Map<string, string>();
  if (!paths.length) return out;
  const { data } = await supabase.storage.from("avatars").createSignedUrls(paths, 3600);
  for (const s of data ?? []) if (s.path && s.signedUrl) out.set(s.path, s.signedUrl);
  return out;
}
