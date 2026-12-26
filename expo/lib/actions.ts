import { useToast } from "@/components/ui/Toast";

import { blockUser, createApplication, unblockUser, updateApplicationStatus } from "./api.gen";
import { type Application, type Job, useWorkspace } from "./workspace";

/** Hiring and safety actions: each shows its result at once and puts it back if the server refuses. */
export function useActions() {
  const { patch, data, refresh } = useWorkspace();
  const toast = useToast();
  const me = data?.me.id ?? "";

  async function place(job: Job, workerId: string, status: "Pending" | "Invited", done: string, failed: string) {
    const temp: Application = {
      id: `temp-${job.id}-${workerId}`, jobId: job.id, workerId, businessId: job.businessId, status,
      workerRated: false, businessRated: false, createdAt: new Date().toISOString(),
    };
    const same = (a: Application) => a.jobId === job.id && a.workerId === workerId;
    const before = data?.applications.find(same);
    patch((w) => ({ ...w, applications: [temp, ...w.applications.filter((a) => !same(a))] }));
    try {
      const real = await createApplication(workerId === me ? { jobId: job.id } : { jobId: job.id, workerId });
      patch((w) => ({ ...w, applications: w.applications.map((a) => (a.id === temp.id ? real : a)) }));
      toast.show({ message: done, symbol: "checkmark" });
    } catch {
      patch((w) => ({ ...w, applications: [...(before ? [before] : []), ...w.applications.filter((a) => a.id !== temp.id)] }));
      toast.show({ message: failed });
    }
  }

  return {
    apply: (job: Job) => place(job, me, "Pending", "Application sent", "Couldn't send your application. Try again."),
    invite: (job: Job, workerId: string) => place(job, workerId, "Invited", "Invitation sent", "Couldn't send the invitation. Try again."),

    async setStatus(app: Application, status: "Pending" | "Shortlisted" | "Completed", done: string) {
      const set = (s: Application["status"]) => patch((w) => ({ ...w, applications: w.applications.map((a) => (a.id === app.id ? { ...a, status: s } : a)) }));
      set(status);
      try {
        await updateApplicationStatus({ id: app.id, status });
        toast.show({ message: done, symbol: "checkmark" });
      } catch {
        set(app.status);
        toast.show({ message: "That didn't save. Try again." });
      }
    },

    async unblock(userId: string) {
      patch((w) => ({ ...w, blockedIds: w.blockedIds.filter((b) => b !== userId) }));
      try {
        await unblockUser({ id: userId });
      } catch {
        toast.show({ message: "Couldn't unblock. Try again." });
        await refresh();
      }
    },

    async block(userId: string) {
      patch((w) => ({ ...w, blockedIds: [...w.blockedIds.filter((b) => b !== userId), userId] }));
      try {
        await blockUser({ userId });
        toast.show({
          message: "Blocked. You won't see them anymore.",
          action: { label: "Undo", onPress: () => { patch((w) => ({ ...w, blockedIds: w.blockedIds.filter((b) => b !== userId) })); void unblockUser({ id: userId }).catch(() => refresh()); } },
        });
      } catch {
        toast.show({ message: "Couldn't block. Try again." });
        await refresh();
      }
    },
  };
}
