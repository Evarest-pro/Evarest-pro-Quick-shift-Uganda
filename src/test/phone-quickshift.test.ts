import { describe, expect, it } from "vitest";

import { avgRating, formatUGX, matchScore, reminders, shiftSummary } from "../../expo/lib/quickshift";
import { matchScore as webMatchScore } from "@/lib/quickshift";

describe("phone matching rules", () => {
  it("gives the same fit percentage as the website", () => {
    const cases: [string[], string, string[], string][] = [
      [["Customer service", "Sales"], "Kakoba", ["Customer service", "Cash handling"], "Kakoba"],
      [["Delivery"], "Ruti", ["Delivery"], "Ruti"],
      [["Cooking"], "Ruti", ["Security"], "Ruti"],
    ];
    for (const c of cases) expect(matchScore(...c)).toBe(webMatchScore(...c));
  });
  it("adds 8 points for the same area and never passes 100", () => {
    expect(matchScore(["Sales", "Cooking"], "Ruti", ["Sales"], "Ruti") - matchScore(["Sales", "Cooking"], "Kakoba", ["Sales"], "Ruti")).toBe(8);
    expect(matchScore(["Sales"], "Ruti", ["Sales"], "Ruti")).toBe(100);
  });
  it("averages reviews by person", () => {
    const r = [{ target: "worker", targetId: "a", stars: 5 }, { target: "worker", targetId: "a", stars: 4 }, { target: "worker", targetId: "b", stars: 1 }];
    expect(avgRating(r, "worker", "a")).toEqual({ avg: 4.5, count: 2 });
    expect(avgRating(r, "business", "a")).toBeNull();
  });
  it("formats pay and shift times", () => {
    expect(formatUGX(30000)).toBe("UGX 30,000");
    expect(shiftSummary({ shiftDate: "2027-01-02", startTime: "08:00:00", endTime: "17:00:00", payUgx: 30000 })).toBe("Sat 2 Jan · 08:00–17:00 · UGX 30,000");
  });
  it("reminds each side of what they owe", () => {
    const apps = [
      { id: "1", status: "Shortlisted", workerRated: false, businessRated: false },
      { id: "2", status: "Completed", workerRated: false, businessRated: true },
      { id: "3", status: "Pending", workerRated: false, businessRated: false },
    ];
    const d = () => ({ shift: "Cashier", other: "Amina" });
    expect(reminders(apps, "worker", d).map((x) => x.id)).toEqual(["1"]);
    expect(reminders(apps, "business", d).map((x) => x.id)).toEqual(["1", "2"]);
  });
});
