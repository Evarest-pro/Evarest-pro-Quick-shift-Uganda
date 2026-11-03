import { describe, it, expect } from "vitest";
import { matchScore, avgRating } from "@/lib/quickshift";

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
