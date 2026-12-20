import type { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import type { PgliteDatabase } from "drizzle-orm/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { claims, privacyRequests, rateLimits } from "@/db/schema";
import { createTestDatabase, testClaim } from "@/db/testing";
import { applyRetention, defaultRetention } from "@/lib/privacy/retention";

// Settled by the owner: what the privacy page says is kept, and for how long, is what
// the daily sweep actually does. A period written on a page and enforced nowhere is a
// promise the registry would be breaking every day it ran.

let client: PGlite;
let db: PgliteDatabase;

beforeAll(async () => {
  ({ client, db } = await createTestDatabase());
});

afterAll(async () => {
  await client.close();
});

beforeEach(async () => {
  await db.delete(claims);
  await db.delete(privacyRequests);
  await db.delete(rateLimits);
});

const now = new Date("2026-09-24T03:17:00.000Z");
const daysAgo = (days: number) => new Date(now.getTime() - days * 86_400_000);
const hoursAgo = (hours: number) => new Date(now.getTime() - hours * 3_600_000);

describe("the periods", () => {
  it("are the ones the owner settled, in configuration", () => {
    expect(defaultRetention).toEqual({ unpaidClaimDays: 30, privacyRequestMonths: 12, rateLimitHours: 24 });
  });
});

describe("a claim never paid for", () => {
  it("has what was typed into it erased once thirty days have passed since its hold ended", async () => {
    const old = testClaim({
      status: "expired",
      displayName: "M. Okafor",
      message: "For the morning it began.",
      giftRecipientEmail: "friend@example.com",
      isGift: true,
      giftFrom: "Mum and Dad",
      createdAt: daysAgo(31),
    });
    await db.insert(claims).values(old);

    const outcome = await applyRetention(db, { now });

    const [row] = await db.select().from(claims).where(eq(claims.registryNumber, old.registryNumber));
    expect(outcome.erasedClaims).toBe(1);
    expect(row).toMatchObject({ status: "expired", displayName: "", message: null, giftRecipientEmail: null, giftFrom: null });
  });

  it("keeps it for the thirty days, in case the buyer comes back to it", async () => {
    const recent = testClaim({ status: "expired", displayName: "M. Okafor", createdAt: daysAgo(29) });
    await db.insert(claims).values(recent);
    await applyRetention(db, { now });
    const [row] = await db.select().from(claims).where(eq(claims.registryNumber, recent.registryNumber));
    expect(row.displayName).toBe("M. Okafor");
  });

  it("never touches an entry, however old", async () => {
    const entry = testClaim({ status: "active", displayName: "M. Okafor", message: "Hello.", createdAt: daysAgo(400) });
    await db.insert(claims).values(entry);
    const outcome = await applyRetention(db, { now });
    const [row] = await db.select().from(claims).where(eq(claims.registryNumber, entry.registryNumber));
    expect(outcome.erasedClaims).toBe(0);
    expect(row).toMatchObject({ displayName: "M. Okafor", message: "Hello." });
  });

  it("counts a claim once, not again on every later sweep", async () => {
    await db.insert(claims).values(testClaim({ status: "expired", displayName: "M. Okafor", createdAt: daysAgo(40) }));
    expect((await applyRetention(db, { now })).erasedClaims).toBe(1);
    expect((await applyRetention(db, { now })).erasedClaims).toBe(0);
  });
});

describe("a privacy request", () => {
  async function request(status: "open" | "done" | "declined", receivedDaysAgo: number) {
    await db.insert(privacyRequests).values({ kind: "other", details: "About my data.", replyEmail: "me@example.com", status, createdAt: daysAgo(receivedDaysAgo) });
  }

  it("is deleted twelve months after it arrived, once it has been answered", async () => {
    await request("done", 370);
    await request("declined", 370);
    const outcome = await applyRetention(db, { now });
    expect(outcome.deletedRequests).toBe(2);
    expect(await db.select().from(privacyRequests)).toHaveLength(0);
  });

  it("is kept while it is still open, and for the twelve months", async () => {
    await request("open", 370);
    await request("done", 300);
    const outcome = await applyRetention(db, { now });
    expect(outcome.deletedRequests).toBe(0);
    expect(await db.select().from(privacyRequests)).toHaveLength(2);
  });
});

describe("the record that limits repeated attempts", () => {
  it("is deleted within a day of its window", async () => {
    await db.insert(rateLimits).values([
      { key: "claims:old", windowStart: hoursAgo(25), count: 3 },
      { key: "claims:new", windowStart: hoursAgo(2), count: 1 },
    ]);
    const outcome = await applyRetention(db, { now });
    expect(outcome.deletedRateLimits).toBe(1);
    expect((await db.select().from(rateLimits)).map((row) => row.key)).toEqual(["claims:new"]);
  });
});
