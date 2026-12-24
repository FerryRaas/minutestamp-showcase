import type { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import type { PgliteDatabase } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { claims, dayStats } from "@/db/schema";
import { createTestDatabase, testClaim } from "@/db/testing";
import { createDatabaseClaimsSource } from "@/lib/registry/database-source";
import type { ClaimsSource } from "@/lib/registry/source";

let client: PGlite;
let db: PgliteDatabase;
let source: ClaimsSource;

beforeAll(async () => {
  ({ client, db } = await createTestDatabase());
  source = createDatabaseClaimsSource(db);

  await db.insert(claims).values([
    testClaim({ minuteIndex: 581, status: "active", moderation: "approved", registryNumber: "MS-000342" }),
    testClaim({ minuteIndex: 0, status: "pending" }),
    testClaim({ minuteIndex: 900, status: "refunded" }),
    testClaim({ minuteIndex: 581, claimDate: "2027-03-15", status: "active", occasion: "eid-al-fitr", certificateLanguage: "ar" }),
  ]);
  await db.insert(dayStats).values([
    { claimDate: "2027-03-14", claimedCount: 1, calendarBand: "standard" },
    { claimDate: "2027-03-20", claimedCount: 5, calendarBand: "standard" },
    { claimDate: "2027-04-01", claimedCount: 9, calendarBand: "notable" },
  ]);
});

afterAll(async () => {
  await client.close();
});

describe("the database claims source", () => {
  it("reports only pending and active claims as held, in minute order", async () => {
    expect(await source.heldMinutes("2027-03-14")).toEqual([
      { minuteIndex: 0, status: "pending" },
      { minuteIndex: 581, status: "active" },
    ]);
    expect(await source.heldMinutes("2027-03-16")).toEqual([]);
  });

  it("reads the materialized day count, and zero for a date with no row", async () => {
    expect(await source.claimedCount("2027-03-14")).toBe(1);
    expect(await source.claimedCount("2027-03-16")).toBe(0);
  });

  it("reads the counts of a date range and nothing outside it", async () => {
    const counts = await source.claimedCounts("2027-03-01", "2027-03-31");
    expect([...counts.entries()].sort()).toEqual([
      ["2027-03-14", 1],
      ["2027-03-20", 5],
    ]);
  });

  it("finds an active entry by its registry number, and never a pending or released one", async () => {
    expect(await source.entryByRegistryNumber("MS-000342")).toMatchObject({
      date: "2027-03-14",
      minuteIndex: 581,
      claim: { status: "active", registryNumber: "MS-000342", moderation: "approved" },
    });

    const [pending] = await db.select({ registryNumber: claims.registryNumber }).from(claims).where(eq(claims.status, "pending"));
    const [refunded] = await db.select({ registryNumber: claims.registryNumber }).from(claims).where(eq(claims.status, "refunded"));
    expect(await source.entryByRegistryNumber(pending!.registryNumber)).toBeNull();
    expect(await source.entryByRegistryNumber(refunded!.registryNumber)).toBeNull();
    expect(await source.entryByRegistryNumber("MS-999999")).toBeNull();
  });

  // The home page's Recently entered. Active entries only, newest first, no names.
  it("lists the latest active entries, newest first, and nothing held or released", async () => {
    await db.insert(claims).values([
      testClaim({ claimDate: "2026-01-05", minuteIndex: 10, status: "active", occasion: "wedding", createdAt: new Date("2020-01-01T08:00:00Z") }),
      testClaim({ claimDate: "2026-01-05", minuteIndex: 11, status: "active", createdAt: new Date("2020-01-02T08:00:00Z") }),
      testClaim({ claimDate: "2026-01-05", minuteIndex: 12, status: "pending", createdAt: new Date("2030-01-01T08:00:00Z") }),
      testClaim({ claimDate: "2026-01-05", minuteIndex: 13, status: "refunded", createdAt: new Date("2030-01-01T08:00:00Z") }),
    ]);

    const recent = await source.recentEntries(10);
    expect(recent).toHaveLength(4);
    expect(recent.map((entry) => entry.stampedAt)).toEqual([...recent.map((entry) => entry.stampedAt)].sort().reverse());
    expect(recent.slice(-2)).toEqual([
      { date: "2026-01-05", minuteIndex: 11, occasion: null, stampedAt: "2020-01-02T08:00:00.000Z", name: null },
      { date: "2026-01-05", minuteIndex: 10, occasion: "wedding", stampedAt: "2020-01-01T08:00:00.000Z", name: null },
    ]);
    expect(await source.recentEntries(1)).toHaveLength(1);
  });

  // The strip carries a name only where its registrant chose to show it and a person approved it (invariant 9).
  it("gives a name to the strip only when it is public and approved, and the minute alone otherwise", async () => {
    await db.insert(claims).values([
      testClaim({ claimDate: "2026-02-05", minuteIndex: 20, status: "active", displayName: "Shown and approved", namePublic: true, moderation: "approved", createdAt: new Date("2031-01-01T08:00:00Z") }),
      testClaim({ claimDate: "2026-02-05", minuteIndex: 21, status: "active", displayName: "Shown, not reviewed", namePublic: true, moderation: "pending", createdAt: new Date("2031-01-02T08:00:00Z") }),
      testClaim({ claimDate: "2026-02-05", minuteIndex: 22, status: "active", displayName: "Kept private", namePublic: false, moderation: "approved", createdAt: new Date("2031-01-03T08:00:00Z") }),
      testClaim({ claimDate: "2026-02-05", minuteIndex: 23, status: "active", displayName: "Refused", namePublic: true, moderation: "rejected", createdAt: new Date("2031-01-04T08:00:00Z") }),
    ]);
    const names = new Map((await source.recentEntries(4)).map((entry) => [entry.minuteIndex, entry.name]));
    expect(names.get(20)).toBe("Shown and approved");
    expect(names.get(21)).toBeNull();
    expect(names.get(22)).toBeNull();
    expect(names.get(23)).toBeNull();
  });

  // The moments (lib/moments/available.ts): many minutes, asked about in one query.
  it("says which of many minutes are held, in one read, and nothing for none", async () => {
    const asked = [
      { date: "2027-03-14", minuteIndex: 0 },
      { date: "2027-03-14", minuteIndex: 581 },
      { date: "2027-03-14", minuteIndex: 900 },
      { date: "2027-03-15", minuteIndex: 0 },
      { date: "2027-03-15", minuteIndex: 581 },
      { date: "2027-03-16", minuteIndex: 581 },
    ];
    const held = (await source.heldAmong(asked)).map((minute) => `${minute.date} ${minute.minuteIndex}`).sort();
    expect(held).toEqual(["2027-03-14 0", "2027-03-14 581", "2027-03-15 581"]);
    expect(await source.heldAmong([])).toEqual([]);
  });

  it("returns the held claim on a minute, and nothing for a free or refunded one", async () => {
    const claim = await source.heldClaim("2027-03-14", 581);
    expect(claim).toMatchObject({
      status: "active",
      registryNumber: "MS-000342",
      displayName: "Test registrant",
      moderation: "approved",
      isFirstOnDate: false,
      certificateUrl: null,
      occasion: null,
      certificateLanguage: "en",
      namePublic: false,
    });
    expect(claim?.stampedAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);

    expect(await source.heldClaim("2027-03-15", 581)).toMatchObject({ occasion: "eid-al-fitr", certificateLanguage: "ar" });
    expect(await source.heldClaim("2027-03-14", 900)).toBeNull();
    expect(await source.heldClaim("2027-03-14", 1)).toBeNull();
  });
});
