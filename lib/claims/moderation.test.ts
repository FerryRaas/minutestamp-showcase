import type { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import type { PgliteDatabase } from "drizzle-orm/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { claims, dayStats } from "@/db/schema";
import { createTestDatabase, testClaim } from "@/db/testing";
import { decideOnName, moderationKeyMatches, moderationQueue } from "@/lib/claims/moderation";

// Invariant 9: nothing a visitor types reaches a public page until a person has read
// it. The queue is that person's, and it holds only what is waiting: an entry whose
// registrant asked for no name in public never needs reading.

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
  await db.delete(dayStats);
});

const waiting = (overrides: Parameters<typeof testClaim>[0] = {}) =>
  testClaim({ status: "active", namePublic: true, moderation: "pending", activatedAt: new Date("2026-09-19T10:00:00Z"), ...overrides });

describe("the queue of names waiting to be read", () => {
  it("holds the entries whose names are meant for the public, oldest first", async () => {
    await db.insert(claims).values([
      waiting({ claimDate: "2027-03-14", minuteIndex: 1, displayName: "Second", activatedAt: new Date("2026-09-19T12:00:00Z") }),
      waiting({ claimDate: "2027-03-14", minuteIndex: 2, displayName: "First", message: "A line.", activatedAt: new Date("2026-09-19T09:00:00Z") }),
    ]);

    const queue = await moderationQueue(db);
    expect(queue.map((item) => item.displayName)).toEqual(["First", "Second"]);
    expect(queue[0]).toMatchObject({ date: "2027-03-14", minuteIndex: 2, message: "A line.", notation: "2027-03-14 · 00:02 · #3", siteLanguage: "en" });
  });

  it("leaves out what nobody will read: withheld names, claims still pending, and decided ones", async () => {
    await db.insert(claims).values([
      waiting({ minuteIndex: 10, namePublic: false }),
      waiting({ minuteIndex: 11, status: "pending" }),
      waiting({ minuteIndex: 12, moderation: "approved" }),
      waiting({ minuteIndex: 13, moderation: "rejected" }),
      waiting({ minuteIndex: 14, displayName: "Waiting" }),
    ]);
    expect((await moderationQueue(db)).map((item) => item.displayName)).toEqual(["Waiting"]);
  });
});

describe("deciding on a name", () => {
  it("approves it, and the entry may show it from then on", async () => {
    const [row] = await db.insert(claims).values(waiting({ minuteIndex: 20 })).returning({ id: claims.id });
    const result = await decideOnName(db, { claimId: row.id, decision: "approve" });

    expect(result).toMatchObject({ ok: true, decision: "approve", registryNumber: expect.any(String) });
    const [after] = await db.select().from(claims).where(eq(claims.id, row.id));
    expect(after.moderation).toBe("approved");
    expect(after.status).toBe("active");
  });

  // Disclosure 5, and the words on the Review step: a name that is
  // not approved means the entry goes back, which releases its minute.
  it("refuses it by taking the entry back out, releasing the minute and recounting the day", async () => {
    const [kept] = await db.insert(claims).values(waiting({ claimDate: "2027-05-05", minuteIndex: 30, moderation: "approved" })).returning({ id: claims.id });
    const [refused] = await db.insert(claims).values(waiting({ claimDate: "2027-05-05", minuteIndex: 31 })).returning({ id: claims.id });
    await db.insert(dayStats).values({ claimDate: "2027-05-05", claimedCount: 2, calendarBand: "standard" });

    const result = await decideOnName(db, { claimId: refused.id, decision: "refuse" });
    expect(result).toMatchObject({ ok: true, decision: "refuse", date: "2027-05-05" });

    const [row] = await db.select().from(claims).where(eq(claims.id, refused.id));
    expect(row.moderation).toBe("rejected");
    expect(row.status).toBe("refunded");

    const [day] = await db.select().from(dayStats).where(eq(dayStats.claimDate, "2027-05-05"));
    expect(day.claimedCount).toBe(1);
    // The entry that was approved is untouched.
    const [other] = await db.select().from(claims).where(eq(claims.id, kept.id));
    expect(other.status).toBe("active");
  });

  it("decides nothing twice, and nothing about an entry it cannot find", async () => {
    const [row] = await db.insert(claims).values(waiting({ minuteIndex: 40 })).returning({ id: claims.id });
    await decideOnName(db, { claimId: row.id, decision: "approve" });
    expect(await decideOnName(db, { claimId: row.id, decision: "refuse" })).toEqual({ ok: false, reason: "already-decided" });
    expect(await decideOnName(db, { claimId: "00000000-0000-0000-0000-000000000000", decision: "approve" })).toEqual({ ok: false, reason: "not-found" });
  });
});

describe("the key to the queue", () => {
  const key = "a".repeat(32);

  it("opens only for the key this deployment was given", () => {
    expect(moderationKeyMatches(key, { MODERATION_KEY: key })).toBe(true);
    expect(moderationKeyMatches(`${key}b`, { MODERATION_KEY: key })).toBe(false);
    expect(moderationKeyMatches("b".repeat(32), { MODERATION_KEY: key })).toBe(false);
  });

  it("opens for nobody where no key, or a guessable one, is set", () => {
    expect(moderationKeyMatches(key, {})).toBe(false);
    expect(moderationKeyMatches("short", { MODERATION_KEY: "short" })).toBe(false);
  });
});
