import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import { getWorkspace, type GetWorkspaceOutput } from "./api.gen";
import { useSession } from "./supabase-auth";

export type Workspace = GetWorkspaceOutput;
export type Person = Workspace["people"][number];
export type Job = Workspace["jobs"][number];
export type Application = Workspace["applications"][number];
export type Rating = Workspace["ratings"][number];
export type Role = "worker" | "business";

type Status = "booting" | "signedOut" | "needsRole" | "ready" | "failed";

type Value = {
  status: Status;
  /** Everything the signed-in person sees, without the people they blocked. */
  data: Workspace | null;
  role: Role | null;
  /** People the caller blocked, for the unblock list. */
  blocked: Person[];
  refresh: () => Promise<void>;
  /** Changes what is shown right away; follow it with the server call and a refresh or a rollback. */
  patch: (change: (w: Workspace) => Workspace) => void;
};

const Ctx = createContext<Value | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { session, loading } = useSession();
  const userId = session?.user.id ?? null;
  const current = useRef(userId);
  current.current = userId;
  const [raw, setRaw] = useState<Workspace | null>(null);
  const [failed, setFailed] = useState(false);

  const refresh = useCallback(async () => {
    const asked = current.current;
    if (!asked) return;
    try {
      const w = await getWorkspace();
      if (current.current !== asked) return;
      setRaw(w);
      setFailed(false);
    } catch {
      if (current.current === asked) setFailed(true);
    }
  }, []);

  useEffect(() => {
    setRaw(null);
    setFailed(false);
    if (userId) void refresh();
  }, [userId, refresh]);

  const patch = useCallback((change: (w: Workspace) => Workspace) => setRaw((w) => (w ? change(w) : w)), []);

  const value = useMemo<Value>(() => {
    const role = raw?.me.role === "worker" || raw?.me.role === "business" ? raw.me.role : null;
    const hidden = new Set(raw?.blockedIds ?? []);
    const data = raw && {
      ...raw,
      people: raw.people.filter((p) => !hidden.has(p.id)),
      jobs: raw.jobs.filter((j) => !j.businessId || !hidden.has(j.businessId)),
      applications: raw.applications.filter((a) => !hidden.has(a.workerId) && !(a.businessId && hidden.has(a.businessId))),
      ratings: raw.ratings.filter((r) => !r.targetId || !hidden.has(r.targetId)),
    };
    const status: Status = loading ? "booting" : !userId ? "signedOut" : !raw ? (failed ? "failed" : "booting") : role ? "ready" : "needsRole";
    return { status, data, role, blocked: raw ? raw.people.filter((p) => hidden.has(p.id)) : [], refresh, patch };
  }, [raw, failed, loading, userId, refresh, patch]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useWorkspace(): Value {
  const v = useContext(Ctx);
  if (!v) throw new Error("useWorkspace needs WorkspaceProvider");
  return v;
}

/** The name a person goes by: businesses by their business name. */
export const displayName = (p: Pick<Person, "fullName" | "businessName"> | undefined, asBusiness = false) =>
  (asBusiness ? p?.businessName || p?.fullName : p?.fullName) || (asBusiness ? "A business" : "A worker");
