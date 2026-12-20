import type { PGlite } from "@electric-sql/pglite";
import type { PgliteDatabase } from "drizzle-orm/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { rateLimits } from "@/db/schema";
import { createTestDatabase } from "@/db/testing";
import { callerFingerprint, callerOf, defaultRateLimits, takeFromBudget } from "@/lib/rate-limit/limit";

// A launch spike, or one bored person with a script, must not be able to hold every
// minute of a day in pending claims. The budget is per caller and per route, in a fixed
// window, kept in the database rather than in a new service.

let client: PGlite;
let db: PgliteDatabase;

beforeAll(async () => {
  ({ client, db } = await createTestDatabase());
});

afterAll(async () => {
  await client.close();
});

beforeEach(async () => {
  await db.delete(rateLimits);
});

const now = new Date("2026-09-20T12:00:00.000Z");
const budget = { limit: 3, windowSeconds: 60 };

describe("a budget per caller", () => {
  it("lets a caller through until the budget is spent, then asks them to wait", async () => {
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      expect(await takeFromBudget(db, { key: "claims:1.2.3.4", budget, now }), `attempt ${attempt}`).toMatchObject({ ok: true });
    }
    expect(await takeFromBudget(db, { key: "claims:1.2.3.4", budget, now })).toEqual({ ok: false, retryAfterSeconds: 60 });
  });

  it("counts each caller and each route on its own", async () => {
    await takeFromBudget(db, { key: "claims:1.2.3.4", budget: { limit: 1, windowSeconds: 60 }, now });
    expect(await takeFromBudget(db, { key: "claims:5.6.7.8", budget: { limit: 1, windowSeconds: 60 }, now })).toMatchObject({ ok: true });
    expect(await takeFromBudget(db, { key: "privacy:1.2.3.4", budget: { limit: 1, windowSeconds: 60 }, now })).toMatchObject({ ok: true });
  });

  it("gives the budget back when the window has passed", async () => {
    await takeFromBudget(db, { key: "claims:1.2.3.4", budget: { limit: 1, windowSeconds: 60 }, now });
    const stillInside = await takeFromBudget(db, { key: "claims:1.2.3.4", budget: { limit: 1, windowSeconds: 60 }, now: new Date(now.getTime() + 59_000) });
    expect(stillInside).toEqual({ ok: false, retryAfterSeconds: 1 });

    const afterwards = await takeFromBudget(db, { key: "claims:1.2.3.4", budget: { limit: 1, windowSeconds: 60 }, now: new Date(now.getTime() + 61_000) });
    expect(afterwards).toMatchObject({ ok: true });
  });

  it("says how long to wait, never a moment less", async () => {
    await takeFromBudget(db, { key: "claims:1.2.3.4", budget: { limit: 1, windowSeconds: 3600 }, now });
    const refused = await takeFromBudget(db, { key: "claims:1.2.3.4", budget: { limit: 1, windowSeconds: 3600 }, now: new Date(now.getTime() + 10_000) });
    expect(refused).toEqual({ ok: false, retryAfterSeconds: 3590 });
  });

  it("keeps one row per caller and route, not one per call", async () => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await takeFromBudget(db, { key: "claims:1.2.3.4", budget, now });
    }
    expect(await db.$count(rateLimits)).toBe(1);
  });
});

describe("who is calling", () => {
  it("reads the caller from the address the proxy passed, taking the first", () => {
    const headers = new Headers({ "x-forwarded-for": "203.0.113.7, 70.41.3.18", "x-real-ip": "70.41.3.18" });
    expect(callerOf(headers)).toBe("203.0.113.7");
  });

  it("falls back to what else it is given, and to one name for all when it is given nothing", () => {
    expect(callerOf(new Headers({ "x-real-ip": "203.0.113.7" }))).toBe("203.0.113.7");
    expect(callerOf(new Headers())).toBe("unknown");
  });
});

describe("the budgets the site ships with", () => {
  it("allows an ordinary buyer far more than they need, and a script far less than it wants", () => {
    expect(defaultRateLimits.claims).toEqual({ limit: 12, windowSeconds: 3600 });
    expect(defaultRateLimits.privacyRequests.limit).toBeLessThanOrEqual(defaultRateLimits.claims.limit);
  });
});

// The record keeps a keyed fingerprint of the caller's address, never the address.
// Keyed, because an unkeyed hash of an IPv4 address is undone by trying all four billion.
describe("the caller, as the record keeps it", () => {
  const headers = new Headers({ "x-forwarded-for": "203.0.113.7" });

  it("is a fingerprint, never the address itself", () => {
    const print = callerFingerprint(headers, { CRON_SECRET: "s1" });
    expect(print).not.toContain("203.0.113.7");
    expect(print).toMatch(/^[0-9a-f]{32}$/);
  });

  it("is the same for the same caller, so the budget still counts them", () => {
    expect(callerFingerprint(headers, { CRON_SECRET: "s1" })).toBe(callerFingerprint(headers, { CRON_SECRET: "s1" }));
    expect(callerFingerprint(new Headers({ "x-forwarded-for": "203.0.113.8" }), { CRON_SECRET: "s1" })).not.toBe(
      callerFingerprint(headers, { CRON_SECRET: "s1" }),
    );
  });

  it("depends on the server's secret, which nobody outside it has", () => {
    expect(callerFingerprint(headers, { CRON_SECRET: "s2" })).not.toBe(callerFingerprint(headers, { CRON_SECRET: "s1" }));
  });
});
