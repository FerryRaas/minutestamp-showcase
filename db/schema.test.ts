import type { PGlite } from "@electric-sql/pglite";
import { asc, eq, sql } from "drizzle-orm";
import type { PgliteDatabase } from "drizzle-orm/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { claims, dayStats, minutes, payments, users } from "@/db/schema";
import { seedMinutes } from "@/db/seed";
import { createTestDatabase, testClaim as claim } from "@/db/testing";
import { minuteIndexToClock } from "@/lib/pricing/minute";
import { minuteBandOf } from "@/lib/pricing/price";

// These run the real migrations against an in-process Postgres, so the constraints
// under test are the ones production gets. Nothing here touches Neon.

const UNIQUE_VIOLATION = "23505";
const CHECK_VIOLATION = "23514";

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
  await db.delete(payments);
  await db.delete(users);
});

/** The Postgres error code, whether the driver throws it directly or wrapped. */
function pgCode(error: unknown): string | undefined {
  let current: unknown = error;
  while (typeof current === "object" && current !== null) {
    if ("code" in current && typeof current.code === "string") return current.code;
    current = "cause" in current ? current.cause : undefined;
  }
  return undefined;
}

async function expectPgError(operation: Promise<unknown>, code: string): Promise<void> {
  const error = await operation.then(
    () => null,
    (caught: unknown) => caught,
  );
  expect(error, `expected Postgres error ${code}, but the statement succeeded`).not.toBeNull();
  expect(pgCode(error)).toBe(code);
}


describe("invariant 8: nothing is pre-seeded except the 1440 minutes", () => {
  it("holds exactly 1440 minutes and no day rows", async () => {
    const [minuteCount] = await db.select({ n: sql<number>`count(*)::int` }).from(minutes);
    const [dayCount] = await db.select({ n: sql<number>`count(*)::int` }).from(dayStats);
    expect(minuteCount?.n).toBe(1440);
    expect(dayCount?.n).toBe(0);
  });
});

describe("the minutes seed", () => {
  it("derives every label and band from the pricing config", async () => {
    const rows = await db.select().from(minutes).orderBy(asc(minutes.minuteIndex));
    expect(rows).toHaveLength(1440);
    rows.forEach((row, minuteIndex) => {
      expect(row.minuteIndex).toBe(minuteIndex);
      expect(row.label).toBe(minuteIndexToClock(minuteIndex));
      expect(row.band).toBe(minuteBandOf(minuteIndex));
    });
  });

  it("can run again without duplicating rows, and repairs any drift", async () => {
    // Both fields drift, so the repair is visible whatever the config calls this minute.
    await db.update(minutes).set({ band: "signature", label: "drifted" }).where(eq(minutes.minuteIndex, 0));

    expect(await seedMinutes(db)).toBe(1440);

    const [midnight] = await db.select().from(minutes).where(eq(minutes.minuteIndex, 0));
    expect(midnight).toEqual({ minuteIndex: 0, label: "00:00", band: minuteBandOf(0) });
  });

  it("refuses a minute index outside 0..1439", async () => {
    await expectPgError(
      db.insert(minutes).values({ minuteIndex: 1440, label: "24:00", band: "standard" }),
      CHECK_VIOLATION,
    );
  });
});

describe("invariant 1: a minute of a date can be claimed exactly once", () => {
  it("is enforced by a partial unique index in the database, not by application code", async () => {
    const result = await client.query<{ indexdef: string }>(
      "select indexdef from pg_indexes where indexname = $1",
      ["claims_unique_active"],
    );
    const definition = result.rows[0]?.indexdef ?? "";
    expect(definition).toContain("CREATE UNIQUE INDEX");
    expect(definition).toContain("(claim_date, minute_index)");
    expect(definition).toContain("WHERE");
    expect(definition).toContain("'pending'");
    expect(definition).toContain("'active'");
  });

  it("rejects a second pending claim on the same minute of the same date", async () => {
    await db.insert(claims).values(claim());
    await expectPgError(db.insert(claims).values(claim()), UNIQUE_VIOLATION);
  });

  it("rejects a new claim while an active one holds the minute", async () => {
    await db.insert(claims).values(claim({ status: "active" }));
    await expectPgError(db.insert(claims).values(claim()), UNIQUE_VIOLATION);
    await expectPgError(db.insert(claims).values(claim({ status: "active" })), UNIQUE_VIOLATION);
  });

  it("frees the minute once the earlier claim is refunded or revoked", async () => {
    const first = claim({ status: "active" });
    await db.insert(claims).values(first);
    await db.update(claims).set({ status: "refunded" }).where(eq(claims.registryNumber, first.registryNumber));
    await db.insert(claims).values(claim());

    const second = claim({ minuteIndex: 582, status: "active" });
    await db.insert(claims).values(second);
    await db.update(claims).set({ status: "revoked" }).where(eq(claims.registryNumber, second.registryNumber));
    await db.insert(claims).values(claim({ minuteIndex: 582 }));
  });

  it("allows the same minute on another date, and another minute on the same date", async () => {
    await db.insert(claims).values(claim());
    await db.insert(claims).values(claim({ claimDate: "2027-03-15" }));
    await db.insert(claims).values(claim({ minuteIndex: 582 }));

    const [held] = await db.select({ n: sql<number>`count(*)::int` }).from(claims);
    expect(held?.n).toBe(3);
  });
});

describe("a claim's occasion and certificate language", () => {
  it("default to no occasion and an English certificate", async () => {
    const row = claim();
    await db.insert(claims).values(row);
    const [stored] = await db
      .select({ occasion: claims.occasion, certificateLanguage: claims.certificateLanguage })
      .from(claims)
      .where(eq(claims.registryNumber, row.registryNumber));
    expect(stored).toEqual({ occasion: null, certificateLanguage: "en" });
  });

  it("store an occasion and a configured language", async () => {
    await db.insert(claims).values(claim({ occasion: "eid-al-fitr", certificateLanguage: "ar" }));
  });

  it("refuse a language that is not configured", async () => {
    await expectPgError(db.insert(claims).values(claim({ certificateLanguage: "de" })), CHECK_VIOLATION);
  });

  // Migration 0011: French and Spanish, as the certificate's language and the site's.
  it("take French and Spanish, as the certificate's language and the site's, and refuse another", async () => {
    await db.insert(claims).values(claim({ certificateLanguage: "fr", siteLanguage: "es" }));
    await expectPgError(db.insert(claims).values(claim({ siteLanguage: "de" })), CHECK_VIOLATION);
  });
});

describe("other constraints the spec relies on", () => {
  it("treats registrant emails case-insensitively", async () => {
    await db.insert(users).values({ email: "Someone@Example.com" });
    await expectPgError(db.insert(users).values({ email: "someone@example.com" }), UNIQUE_VIOLATION);
  });

  it("keeps payment provider references unique, so webhooks can be idempotent", async () => {
    const payment = {
      provider: "paddle",
      providerRef: "txn_0001",
      amountCents: 700,
      currency: "USD",
      status: "succeeded",
    };
    await db.insert(payments).values(payment);
    await expectPgError(db.insert(payments).values(payment), UNIQUE_VIOLATION);
  });

  it("never reuses a registry number", async () => {
    const first = claim();
    await db.insert(claims).values(first);
    await expectPgError(
      db.insert(claims).values(claim({ minuteIndex: 900, registryNumber: first.registryNumber })),
      UNIQUE_VIOLATION,
    );
  });
});
