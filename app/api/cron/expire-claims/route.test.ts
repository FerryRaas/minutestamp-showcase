import { describe, expect, it, vi } from "vitest";

// The sweep runs on Vercel's schedule and for nobody else. Without a secret set, it
// answers no one at all, so a deployment that forgets to configure it cannot be poked.

const call = async (headers: Record<string, string> = {}) => {
  const { GET } = await import("@/app/api/cron/expire-claims/route");
  return GET(new Request("https://minutestamp.example/api/cron/expire-claims", { headers }));
};

describe("the sweep of holds that ran out", () => {
  it("answers nobody when no secret is configured", async () => {
    vi.stubEnv("CRON_SECRET", "");
    expect((await call({ authorization: "Bearer anything" })).status).toBe(401);
    vi.unstubAllEnvs();
  });

  it("refuses a caller without the secret", async () => {
    vi.stubEnv("CRON_SECRET", "a-long-cron-secret");
    expect((await call()).status).toBe(401);
    expect((await call({ authorization: "Bearer not-it" })).status).toBe(401);
    vi.unstubAllEnvs();
  });
});
