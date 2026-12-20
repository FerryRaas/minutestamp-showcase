import type { PGlite } from "@electric-sql/pglite";
import type { PgliteDatabase } from "drizzle-orm/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { events } from "@/db/schema";
import { createTestDatabase } from "@/db/testing";
import { funnelSince, logEvent, refererHost } from "@/lib/events/log";

// The one number that decides the product's
// future is paid claims against claims started. It is counted here, on our own server, so
// there is no third party, no consent question and no cost — and no names or addresses in
// the log, only what a claim was.

let client: PGlite;
let db: PgliteDatabase;

beforeAll(async () => {
  ({ client, db } = await createTestDatabase());
});

afterAll(async () => {
  await client.close();
});

beforeEach(async () => {
  await db.delete(events);
});

const now = new Date("2026-09-20T12:00:00.000Z");

describe("the log of what happened", () => {
  it("keeps the kind, the minute and what the claim was, and nothing about who", async () => {
    await logEvent(db, { kind: "claim.created", minuteIndex: 581, payload: { date: "2027-03-14", priceCents: 1100, from: "x.com" }, now });
    const [row] = await db.select().from(events);
    expect(row).toMatchObject({ kind: "claim.created", minuteIndex: 581, payload: { date: "2027-03-14", priceCents: 1100, from: "x.com" } });
    expect(JSON.stringify(row)).not.toMatch(/@|name/i);
  });

  it("never throws, because measuring must not break what it measures", async () => {
    const broken = { insert: () => { throw new Error("the log is down"); } } as unknown as PgliteDatabase;
    await expect(logEvent(broken, { kind: "claim.created", now })).resolves.toBeUndefined();
  });
});

describe("the funnel", () => {
  const started = (from: string, at: Date) => logEvent(db, { kind: "claim.created", payload: { priceCents: 700, from }, now: at });
  const paid = (at: Date) => logEvent(db, { kind: "claim.paid", payload: { priceCents: 700 }, now: at });

  it("counts what was started, what was paid, and what came in", async () => {
    await started("x.com", now);
    await started("x.com", now);
    await started("none", now);
    await paid(now);

    const funnel = await funnelSince(db, { days: 7, now: new Date(now.getTime() + 3_600_000) });
    expect(funnel).toMatchObject({ started: 3, paid: 1, centsPaid: 700 });
    expect(funnel.conversion).toBeCloseTo(1 / 3, 5);
  });

  it("says where the started claims came from, the commonest first", async () => {
    await started("x.com", now);
    await started("x.com", now);
    await started("reddit.com", now);
    const funnel = await funnelSince(db, { days: 7, now: new Date(now.getTime() + 60_000) });
    expect(funnel.sources).toEqual([
      { from: "x.com", started: 2 },
      { from: "reddit.com", started: 1 },
    ]);
  });

  it("looks only as far back as it is asked to", async () => {
    await started("x.com", new Date(now.getTime() - 40 * 86_400_000));
    await started("x.com", now);
    expect((await funnelSince(db, { days: 7, now: new Date(now.getTime() + 60_000) })).started).toBe(1);
    expect((await funnelSince(db, { days: 90, now: new Date(now.getTime() + 60_000) })).started).toBe(2);
  });

  it("counts nothing as nothing, rather than dividing by it", async () => {
    expect(await funnelSince(db, { days: 7, now })).toMatchObject({ started: 0, paid: 0, centsPaid: 0, conversion: 0, sources: [] });
  });
});

describe("where a visitor came from", () => {
  it("keeps the host and drops the rest of the address", () => {
    expect(refererHost("https://x.com/someone/status/123?utm=abc")).toBe("x.com");
    expect(refererHost("https://www.reddit.com/r/somewhere/")).toBe("reddit.com");
  });

  it("says none for a visitor who came with no referrer, or with a broken one", () => {
    expect(refererHost(null)).toBe("none");
    expect(refererHost("not a url")).toBe("none");
  });
});
