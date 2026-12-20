import type { PGlite } from "@electric-sql/pglite";
import { sql } from "drizzle-orm";
import type { PgliteDatabase } from "drizzle-orm/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { claims, dayStats } from "@/db/schema";
import { DEMO_REGISTRY_PREFIX, clearDemoClaims, demoDates, seedDemoClaims } from "@/db/seed-claims";
import { createTestDatabase, testClaim } from "@/db/testing";

// The entries a registry that has only just opened shows.
// Everything it writes is marked and removable.

let client: PGlite;
let db: PgliteDatabase;
const today = "2026-09-19";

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

describe("the seeded entries", () => {
  it("writes active entries on the days a visitor is most likely to open, and counts them", async () => {
    const result = await seedDemoClaims(db, { today });
    expect(result.dates).toBe(demoDates(today).length);
    expect(result.claims).toBeGreaterThanOrEqual(4 * result.dates);

    const rows = await db.select().from(claims);
    expect(rows).toHaveLength(result.claims);
    for (const row of rows) {
      expect(row.status).toBe("active");
      expect(row.moderation).toBe("approved");
      expect(row.activatedAt).not.toBeNull();
      expect(row.registryNumber.startsWith(DEMO_REGISTRY_PREFIX)).toBe(true);
    }

    const days = await db.select().from(dayStats);
    expect(days).toHaveLength(result.dates);
    for (const day of days) {
      const [{ active }] = await db
        .select({ active: sql<number>`count(*)::int` })
        .from(claims)
        .where(sql`${claims.claimDate} = ${day.claimDate} and ${claims.status} = 'active'`);
      expect(day.claimedCount).toBe(active);
    }
  });

  it("gives each date one first entry, and each day its own minutes", async () => {
    await seedDemoClaims(db, { today });
    const rows = await db.select({ date: claims.claimDate, minuteIndex: claims.minuteIndex, first: claims.isFirstOnDate }).from(claims);
    const byDate = new Map<string, typeof rows>();
    for (const row of rows) byDate.set(row.date, [...(byDate.get(row.date) ?? []), row]);
    for (const [date, day] of byDate) {
      expect(day.filter((row) => row.first), date).toHaveLength(1);
      expect(new Set(day.map((row) => row.minuteIndex)).size, date).toBe(day.length);
    }
  });

  it("writes the same entries every time, and replaces its own rather than doubling them", async () => {
    const first = await seedDemoClaims(db, { today });
    const before = await db.select({ number: claims.registryNumber }).from(claims).orderBy(claims.registryNumber);
    const again = await seedDemoClaims(db, { today });
    const after = await db.select({ number: claims.registryNumber }).from(claims).orderBy(claims.registryNumber);
    expect(again).toEqual(first);
    expect(after).toEqual(before);
  });

  it("takes itself out again, leaving a real entry and its count alone", async () => {
    const real = testClaim({ claimDate: "2027-05-05", minuteIndex: 5, status: "active" });
    await db.insert(claims).values(real);
    await db.insert(dayStats).values({ claimDate: "2027-05-05", claimedCount: 1, calendarBand: "standard" });
    const seeded = await seedDemoClaims(db, { today });

    expect(await clearDemoClaims(db)).toBe(seeded.claims);
    const left = await db.select({ number: claims.registryNumber }).from(claims);
    expect(left).toEqual([{ number: real.registryNumber }]);
    const [day] = await db.select().from(dayStats).where(sql`${dayStats.claimDate} = '2027-05-05'`);
    expect(day.claimedCount).toBe(1);
  });
});
