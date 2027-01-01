// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

// An enum value in a response that this build was not generated with reaches screens as this literal.
export const UNKNOWN_ENUM_VALUE = "__unknown__";

interface EnumShape {
  enum?: unknown[];
  props?: Record<string, EnumShape>;
  items?: EnumShape;
  anyOf?: Record<string, EnumShape>;
}

function _knownEnums(value: unknown, shape: EnumShape): unknown {
  if (shape.enum) return shape.enum.includes(value) ? value : UNKNOWN_ENUM_VALUE;
  if (shape.anyOf) {
    const branch = shape.anyOf[value === null ? "null" : Array.isArray(value) ? "array" : typeof value];
    return branch ? _knownEnums(value, branch) : value;
  }
  if (Array.isArray(value)) {
    const items = shape.items;
    return items ? value.map((item) => _knownEnums(item, items)) : value;
  }
  if (value !== null && typeof value === "object" && shape.props) {
    const record = value as Record<string, unknown>;
    for (const [key, prop] of Object.entries(shape.props)) {
      if (Object.prototype.hasOwnProperty.call(record, key)) record[key] = _knownEnums(record[key], prop);
    }
  }
  return value;
}

export interface BlockUserInput {
  userId: string;
}
export interface BlockUserOutput {
  userId: string;
}
/** Hides another person's shifts, applications, messages and reviews from the caller. */
export function blockUser(input: BlockUserInput): Promise<BlockUserOutput> {
  return api.post<BlockUserOutput>(`/api/public/blocks`, input);
}

export interface ChooseRoleInput {
  role: "worker" | "business";
  businessName?: string;
}
export interface ChooseRoleOutput {
  role: "worker" | "business" | "__unknown__";
}
/** Sets the account's one role. It can only be chosen once. */
export function chooseRole(input: ChooseRoleInput): Promise<ChooseRoleOutput> {
  return api.post<ChooseRoleOutput>(`/api/public/profile`, input).then((data) => _knownEnums(data, {"props":{"role":{"enum":["worker","business"]}}}) as ChooseRoleOutput);
}

export interface CreateApplicationInput {
  jobId: string;
  workerId?: string;
}
export interface CreateApplicationOutput {
  id: string;
  jobId: string;
  workerId: string;
  businessId: string | null;
  status: "Invited" | "Pending" | "Shortlisted" | "Completed" | "__unknown__";
  workerRated: boolean;
  businessRated: boolean;
  createdAt: string;
}
/** A worker applies to a shift (or accepts an invitation); a business invites a worker by naming them. */
export function createApplication(input: CreateApplicationInput): Promise<CreateApplicationOutput> {
  return api.post<CreateApplicationOutput>(`/api/public/applications`, input).then((data) => _knownEnums(data, {"props":{"status":{"enum":["Invited","Pending","Shortlisted","Completed"]}}}) as CreateApplicationOutput);
}

export interface CreateJobInput {
  title: string;
  location: string;
  /**
   * @minItems 1
   * @maxItems 12
   */
  skills: string[];
  description?: string;
  shiftDate: string;
  startTime: string;
  endTime: string;
  payUgx: number;
}
export interface CreateJobOutput {
  id: string;
  businessId: string | null;
  businessName: string | null;
  title: string;
  location: string;
  skills: string[];
  description: string;
  createdAt: string;
  shiftDate: string | null;
  startTime: string | null;
  endTime: string | null;
  payUgx: number | null;
}
/** A business posts a shift. */
export function createJob(input: CreateJobInput): Promise<CreateJobOutput> {
  return api.post<CreateJobOutput>(`/api/public/jobs`, input);
}

export interface CreateRatingInput {
  applicationId: string;
  stars: number;
  text?: string;
}
export interface CreateRatingOutput {
  id: string;
  target: "worker" | "business" | "__unknown__";
  targetId: string | null;
  targetName: string;
  stars: number;
  text: string;
  createdAt: string;
  applicationId: string | null;
}
/** One review per side, only after the shift is completed. Who is reviewed follows from who is asking. */
export function createRating(input: CreateRatingInput): Promise<CreateRatingOutput> {
  return api.post<CreateRatingOutput>(`/api/public/ratings`, input).then((data) => _knownEnums(data, {"props":{"target":{"enum":["worker","business"]}}}) as CreateRatingOutput);
}

export interface DeleteAccountOutput {
  deleted: boolean;
}
/** Permanently deletes the caller's own account and everything attached to it. */
export function deleteAccount(): Promise<DeleteAccountOutput> {
  return api.delete<DeleteAccountOutput>(`/api/public/account`);
}

export interface GetAppLinksOutput {
  resetPasswordUrl: string;
  privacyUrl: string;
}
/** Website pages the phone app sends people to. Holds no personal data. */
export function getAppLinks(): Promise<GetAppLinksOutput> {
  return api.get<GetAppLinksOutput>(`/api/public/links`);
}

export interface GetWorkspaceOutput {
  me: {
    id: string;
    fullName: string;
    businessName: string | null;
    location: string | null;
    about: string;
    skills: string[];
    verified: boolean;
    avatarUrl: string | null;
    role: ("worker" | "business" | "__unknown__") | null;
  };
  people: {
    id: string;
    fullName: string;
    businessName: string | null;
    location: string | null;
    about: string;
    skills: string[];
    verified: boolean;
    avatarUrl: string | null;
  }[];
  jobs: {
    id: string;
    businessId: string | null;
    businessName: string | null;
    title: string;
    location: string;
    skills: string[];
    description: string;
    createdAt: string;
    shiftDate: string | null;
    startTime: string | null;
    endTime: string | null;
    payUgx: number | null;
  }[];
  applications: {
    id: string;
    jobId: string;
    workerId: string;
    businessId: string | null;
    status: "Invited" | "Pending" | "Shortlisted" | "Completed" | "__unknown__";
    workerRated: boolean;
    businessRated: boolean;
    createdAt: string;
  }[];
  ratings: {
    id: string;
    target: "worker" | "business" | "__unknown__";
    targetId: string | null;
    targetName: string;
    stars: number;
    text: string;
    createdAt: string;
    applicationId: string | null;
  }[];
  blockedIds: string[];
}
/** Everything the signed-in worker or business sees: profile, people, shifts, applications and reviews. */
export function getWorkspace(): Promise<GetWorkspaceOutput> {
  return api.get<GetWorkspaceOutput>(`/api/public/workspace`).then((data) => _knownEnums(data, {"props":{"me":{"props":{"role":{"anyOf":{"string":{"enum":["worker","business"]}}}}},"applications":{"items":{"props":{"status":{"enum":["Invited","Pending","Shortlisted","Completed"]}}}},"ratings":{"items":{"props":{"target":{"enum":["worker","business"]}}}}}}) as GetWorkspaceOutput);
}

export interface ListMessagesInput {
  id: string;
}
export interface ListMessagesOutput {
  messages: {
    id: string;
    senderId: string;
    body: string;
    createdAt: string;
  }[];
}
/** The latest 200 messages between the worker and the business of one application, oldest first. */
export function listMessages(input: ListMessagesInput): Promise<ListMessagesOutput> {
  const { id, ...rest } = input;
  return api.get<ListMessagesOutput>(`/api/public/applications/${encodeURIComponent(String(id))}/messages` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface ReportUserInput {
  userId: string;
  reason: string;
  note?: string;
  applicationId?: string;
}
export interface ReportUserOutput {
  id: string;
}
/** Reports another person, optionally about one application's messages or review. */
export function reportUser(input: ReportUserInput): Promise<ReportUserOutput> {
  return api.post<ReportUserOutput>(`/api/public/reports`, input);
}

export interface SendMessageInput {
  id: string;
  body: string;
}
export interface SendMessageOutput {
  id: string;
  senderId: string;
  body: string;
  createdAt: string;
}
export function sendMessage(input: SendMessageInput): Promise<SendMessageOutput> {
  const { id, ...rest } = input;
  return api.post<SendMessageOutput>(`/api/public/applications/${encodeURIComponent(String(id))}/messages`, rest);
}

export interface UnblockUserInput {
  id: string;
}
export interface UnblockUserOutput {
  userId: string;
}
export function unblockUser(input: UnblockUserInput): Promise<UnblockUserOutput> {
  const { id, ...rest } = input;
  return api.delete<UnblockUserOutput>(`/api/public/blocks/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface UpdateApplicationStatusInput {
  id: string;
  status: "Pending" | "Shortlisted" | "Completed";
}
export interface UpdateApplicationStatusOutput {
  id: string;
  jobId: string;
  workerId: string;
  businessId: string | null;
  status: "Invited" | "Pending" | "Shortlisted" | "Completed" | "__unknown__";
  workerRated: boolean;
  businessRated: boolean;
  createdAt: string;
}
/** Worker accepts an invitation (Pending); the business shortlists, then marks the shift completed. */
export function updateApplicationStatus(input: UpdateApplicationStatusInput): Promise<UpdateApplicationStatusOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdateApplicationStatusOutput>(`/api/public/applications/${encodeURIComponent(String(id))}`, rest).then((data) => _knownEnums(data, {"props":{"status":{"enum":["Invited","Pending","Shortlisted","Completed"]}}}) as UpdateApplicationStatusOutput);
}

export interface UpdateProfileInput {
  fullName?: string;
  location?: string;
  about?: string;
  /**
   * @maxItems 12
   */
  skills?: string[];
  businessName?: string;
}
export interface UpdateProfileOutput {
  id: string;
  fullName: string;
  businessName: string | null;
  location: string | null;
  about: string;
  skills: string[];
  verified: boolean;
  avatarUrl: string | null;
  role: ("worker" | "business" | "__unknown__") | null;
}
export function updateProfile(input: UpdateProfileInput = {}): Promise<UpdateProfileOutput> {
  return api.patch<UpdateProfileOutput>(`/api/public/profile`, input).then((data) => _knownEnums(data, {"props":{"role":{"anyOf":{"string":{"enum":["worker","business"]}}}}}) as UpdateProfileOutput);
}

export interface UploadAvatarInput {
  base64: string;
  contentType: "image/jpeg" | "image/png" | "image/webp";
}
export interface UploadAvatarOutput {
  id: string;
  fullName: string;
  businessName: string | null;
  location: string | null;
  about: string;
  skills: string[];
  verified: boolean;
  avatarUrl: string | null;
  role: ("worker" | "business" | "__unknown__") | null;
}
/** Replaces the caller's profile photo. The phone sends a small, already resized image. */
export function uploadAvatar(input: UploadAvatarInput): Promise<UploadAvatarOutput> {
  return api.post<UploadAvatarOutput>(`/api/public/profile/avatar`, input).then((data) => _knownEnums(data, {"props":{"role":{"anyOf":{"string":{"enum":["worker","business"]}}}}}) as UploadAvatarOutput);
}

export interface VerifyPhoneInput {}
export interface VerifyPhoneOutput {
  id: string;
  fullName: string;
  businessName: string | null;
  location: string | null;
  about: string;
  skills: string[];
  verified: boolean;
  avatarUrl: string | null;
  role: ("worker" | "business" | "__unknown__") | null;
}
/** Marks the calling worker as verified. The check is simulated: no code is sent. */
export function verifyPhone(input: VerifyPhoneInput = {}): Promise<VerifyPhoneOutput> {
  return api.post<VerifyPhoneOutput>(`/api/public/profile/verify`, input).then((data) => _knownEnums(data, {"props":{"role":{"anyOf":{"string":{"enum":["worker","business"]}}}}}) as VerifyPhoneOutput);
}
