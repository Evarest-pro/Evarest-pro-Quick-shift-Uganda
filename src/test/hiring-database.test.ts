import { describe, expect, it } from "vitest";
import { supabase } from "@/integrations/supabase/client";

// Opt-in checks exercise the actual database boundary, not a mock or UI guard.
// Supply a test worker's access token through the environment; never persist it.
const token = process.env['QUICKSHIFT_TEST_WORKER_TOKEN'];
const applicationId = process.env['QUICKSHIFT_TEST_APPLICATION_ID'];
describe.skipIf(!token || !applicationId)("database hiring safeguards", () => {
  it("rejects a worker marking their own pending shift Completed", async () => {
    if (!token || !applicationId) throw new Error("Missing test session");
    const { error } = await supabase.from("applications")
      .update({ status: "Completed" }).eq("id", applicationId)
      .setHeader("Authorization", `Bearer ${token}`);
    expect(error?.message).toBe("Invalid shift status transition");
  });

  it("rejects a review before the shift is Completed", async () => {
    if (!token || !applicationId) throw new Error("Missing test session");
    const { error } = await supabase.from("ratings").insert({
      application_id: applicationId, target: "business", stars: 5, text: "",
    }).setHeader("Authorization", `Bearer ${token}`);
    expect(error?.message).toBe("Reviews require a completed shift");
  });
});