import { describe, it, expect } from "vitest";
import { matchScore, avgRating, applyToJob, transitionApplication, canRate, SEED_JOBS, SEED_WORKERS, load, save, type BizApp } from "@/lib/quickshift";

describe("matchScore", () => {
  it("cosine of 2 shared of 3 vs 2 skills = 2/sqrt(6) ≈ 82%", () => {
    expect(matchScore(["Cash handling", "Customer service", "Sales"], "Ruti", ["Cash handling", "Customer service"], "Kakoba")).toBe(82);
  });
  it("adds 8 points for same location", () => {
    expect(matchScore(["Cash handling", "Customer service", "Sales"], "Kakoba", ["Cash handling", "Customer service"], "Kakoba")).toBe(90);
  });
  it("clamps to 100", () => {
    expect(matchScore(["Delivery"], "Ruti", ["Delivery"], "Ruti")).toBe(100);
  });
  it("no overlap = 0", () => {
    expect(matchScore(["Farming"], "Ruti", ["Delivery"], "Kakoba")).toBe(0);
  });
});

describe("avgRating", () => {
  it("averages a worker's stars to one decimal", () => {
    const r = [5, 5, 4].map((stars, i) => ({ id: String(i), target: "worker" as const, name: "A", stars, text: "", at: i }));
    expect(avgRating(r, "worker", "A")).toEqual({ avg: 4.7, count: 3 });
  });
  it("returns null with no ratings", () => {
    expect(avgRating([], "worker", "A")).toBeNull();
  });
});

describe("shared application lifecycle", () => {
  it("starts applications as Pending and avoids duplicates", () => {
    const job = SEED_JOBS[0], worker = SEED_WORKERS[0];
    if (!job || !worker) throw new Error("Missing seed");
    const apps = applyToJob([], job, worker, "Shop");
    expect(apps[0]?.status).toBe("Pending");
    expect(apps[0]?.workerId).toBe("w1");
    expect(applyToJob(apps, job, worker, "Shop")).toHaveLength(1);
  });
  it("accepts an invitation without duplicating it", () => {
    const job = SEED_JOBS[0], worker = SEED_WORKERS[0];
    if (!job || !worker) throw new Error("Missing seed");
    const invite: BizApp = { id: "invite", jobId: job.id, jobTitle: job.title, workerId: worker.id, workerName: worker.name, status: "Invited", at: 1 };
    const accepted = applyToJob([invite], job, worker, "Shop");
    expect(accepted).toHaveLength(1);
    expect(accepted[0]?.id).toBe("invite");
    expect(accepted[0]?.status).toBe("Pending");
  });
  it("requires shortlisting before completion", () => {
    const pending: BizApp = { id: "a", jobId: "j", jobTitle: "Shift", workerId: "w1", workerName: "Amina", status: "Pending", at: 1 };
    expect(transitionApplication([pending], "a", "Completed")[0]?.status).toBe("Pending");
    const shortlisted = transitionApplication([pending], "a", "Shortlisted");
    expect(shortlisted[0]?.status).toBe("Shortlisted");
    expect(transitionApplication(shortlisted, "a", "Completed")[0]?.completed).toBe(true);
  });
  it("allows each side to review only once after completion", () => {
    const a: BizApp = { id: "a", jobId: "j", jobTitle: "Shift", workerId: "w1", workerName: "Amina", status: "Pending", at: 1 };
    expect(canRate(a, "business")).toBe(false);
    expect(canRate(a, "worker")).toBe(false);
    expect(canRate({ ...a, completed: true }, "business")).toBe(true);
    expect(canRate({ ...a, completed: true, businessRated: true }, "business")).toBe(false);
    expect(canRate({ ...a, completed: true, rated: true }, "worker")).toBe(false);
  });
  it("keeps new reviews attached after a profile rename", () => {
    expect(avgRating([{ id: "r", target: "worker", targetId: "w1", name: "Old name", stars: 5, text: "", at: 1 }], "worker", "New name", "w1")).toEqual({ avg: 5, count: 1 });
  });
  it("persists application status through a storage round trip", () => {
    save("testApplications", [{ id: "a", status: "Completed" }]);
    expect(load("testApplications", [])).toEqual([{ id: "a", status: "Completed" }]);
    localStorage.removeItem("qs_testApplications");
  });
});

import { reminders } from "@/lib/quickshift";
describe("reminders", () => {
  const base: BizApp = { id: "a", jobId: "j", jobTitle: "Cashier", workerId: "w", workerName: "Amina", at: 1, status: "Shortlisted" };
  it("reminds workers about shortlisted (upcoming) shifts", () => {
    expect(reminders([base], "worker")).toHaveLength(1);
  });
  it("reminds businesses to complete shortlisted shifts and review completed ones", () => {
    expect(reminders([base, { ...base, id: "b", status: "Completed", completed: true }], "business")).toHaveLength(2);
    expect(reminders([{ ...base, status: "Completed", completed: true, rated: true }], "business")).toHaveLength(0);
  });
  it("gives no reminders for pending applications", () => {
    expect(reminders([{ ...base, status: "Pending" }], "worker")).toHaveLength(0);
  });
});
