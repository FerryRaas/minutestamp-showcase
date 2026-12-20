import type { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import type { PgliteDatabase } from "drizzle-orm/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { claims, dayStats, payments } from "@/db/schema";
import { createTestDatabase, testClaim } from "@/db/testing";
import { activateClaim } from "@/lib/claims/activate";
import { claimById, claimByProviderRef } from "@/lib/claims/lookup";
import { takeClaim } from "@/lib/claims/create";
import type { ClaimInput } from "@/lib/claims/input";
import type { PaymentEvent, PaymentProvider } from "@/lib/payments/provider";

// Invariant 5: a claim goes active from the payment webhook and from nothing else.
// The handling is idempotent on the provider's reference, since a
// provider may deliver the same event twice, and the browser's redirect may never arrive.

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
  await db.delete(dayStats);
});

const today = "2026-09-19";
const now = new Date("2026-09-19T13:00:00.000Z");
const paidAt = new Date("2026-09-19T13:02:30.000Z");
const site = new URL("https://minutestamp.example");

const input: ClaimInput = {
  date: "2027-03-14",
  minuteIndex: 581,
  displayName: "M. Okafor",
  message: null,
  namePublic: true, messagePublic: true,
  anniversary: false,
  occasion: null,
  certificateLanguage: "en",
  isGift: false,
  giftFrom: null,
  siteLanguage: "en",
};

let nextRef = 0;
const provider: PaymentProvider = {
  name: "test",
  async createCheckout() {
    nextRef += 1;
    return { providerRef: `ref_${nextRef}`, url: `${site.origin}/pay/${nextRef}` };
  },
  async readEvent() {
    return null;
  },
};

async function taken(claim: Partial<ClaimInput> = {}, at: Date = now) {
  const result = await takeClaim(db, { ...input, ...claim }, { provider, today, now: at, site });
  if (!result.ok) throw new Error("the claim was refused");
  const [row] = await db
    .select({ providerRef: payments.providerRef })
    .from(claims)
    .innerJoin(payments, eq(payments.id, claims.paymentId))
    .where(eq(claims.id, result.claim.claimId));
  return { ...result.claim, providerRef: row.providerRef };
}

const paidEvent = (claimId: string, providerRef: string, amountCents = 1100): PaymentEvent => ({
  kind: "paid",
  providerRef,
  reference: claimId,
  amountCents,
  currency: "USD",
  buyerEmail: "buyer@example.com",
  raw: { id: providerRef },
});

describe("a payment landing", () => {
  it("makes the claim an entry, stamps it, and counts it towards its day", async () => {
    const claim = await taken();
    const result = await activateClaim(db, paidEvent(claim.claimId, claim.providerRef), { now: paidAt });

    expect(result).toMatchObject({ ok: true, outcome: "activated", date: "2027-03-14", minuteIndex: 581, registryNumber: claim.registryNumber });

    const [row] = await db.select().from(claims);
    expect(row.status).toBe("active");
    expect(row.activatedAt?.toISOString()).toBe(paidAt.toISOString());
    // The first entry of its date, which the certificate marks.
    expect(row.isFirstOnDate).toBe(true);
    // Invariant 9: a name waits for a person, whatever the payment did.
    expect(row.moderation).toBe("pending");

    const [payment] = await db.select().from(payments);
    expect(payment.status).toBe("succeeded");
    expect(payment.raw).toEqual({ id: claim.providerRef });

    // Invariant 8: the day's row is made on the first claim, not before.
    const [day] = await db.select().from(dayStats);
    expect(day).toMatchObject({ claimDate: "2027-03-14", claimedCount: 1, calendarBand: "standard" });
  });

  it("does nothing the second time the same payment arrives", async () => {
    const claim = await taken();
    const event = paidEvent(claim.claimId, claim.providerRef);
    await activateClaim(db, event, { now: paidAt });
    const again = await activateClaim(db, event, { now: new Date(paidAt.getTime() + 60_000) });

    expect(again).toMatchObject({ ok: true, outcome: "already" });
    const [row] = await db.select().from(claims);
    expect(row.activatedAt?.toISOString()).toBe(paidAt.toISOString());
    const [day] = await db.select().from(dayStats);
    expect(day.claimedCount).toBe(1);
  });

  it("counts each entry of a day once, and marks only the earliest as its first", async () => {
    const first = await taken({ minuteIndex: 100 });
    const second = await taken({ minuteIndex: 200 });
    await activateClaim(db, paidEvent(first.claimId, first.providerRef), { now: paidAt });
    await activateClaim(db, paidEvent(second.claimId, second.providerRef), { now: new Date(paidAt.getTime() + 60_000) });

    const rows = await db.select({ minuteIndex: claims.minuteIndex, first: claims.isFirstOnDate }).from(claims).orderBy(claims.minuteIndex);
    expect(rows).toEqual([
      { minuteIndex: 100, first: true },
      { minuteIndex: 200, first: false },
    ]);
    const [day] = await db.select().from(dayStats);
    expect(day.claimedCount).toBe(2);
  });

  it("ignores a payment for something it never took", async () => {
    expect(await activateClaim(db, paidEvent("00000000-0000-0000-0000-000000000000", "ref_unknown"), { now: paidAt })).toEqual({
      ok: false,
      reason: "unknown-payment",
    });
  });

  it("takes back a minute whose hold ran out, when it is still free", async () => {
    const claim = await taken();
    await db.update(claims).set({ status: "expired" }).where(eq(claims.id, claim.claimId));

    const result = await activateClaim(db, paidEvent(claim.claimId, claim.providerRef), { now: paidAt });
    expect(result).toMatchObject({ ok: true, outcome: "activated" });
    const [row] = await db.select().from(claims);
    expect(row.status).toBe("active");
  });

  // The one case where money must go back: the hold ran out and somebody else took it.
  it("refuses a minute that went to someone else, and says the payment needs returning", async () => {
    const claim = await taken();
    await db.update(claims).set({ status: "expired" }).where(eq(claims.id, claim.claimId));
    await db.insert(claims).values(testClaim({ claimDate: "2027-03-14", minuteIndex: 581, status: "active" }));

    const result = await activateClaim(db, paidEvent(claim.claimId, claim.providerRef), { now: paidAt });
    expect(result).toEqual({ ok: false, reason: "minute-taken" });

    // The payment is still recorded as taken, so it can be found and returned.
    const [payment] = await db.select().from(payments).where(eq(payments.providerRef, claim.providerRef));
    expect(payment.status).toBe("succeeded");
    const [row] = await db.select().from(claims).where(eq(claims.id, claim.claimId));
    expect(row.status).toBe("expired");
  });

  it("releases the minute when the payment fails, and counts nothing", async () => {
    const claim = await taken();
    const result = await activateClaim(db, { ...paidEvent(claim.claimId, claim.providerRef), kind: "failed" }, { now: paidAt });

    expect(result).toMatchObject({ ok: true, outcome: "released" });
    const [row] = await db.select().from(claims);
    expect(row.status).toBe("expired");
    expect(row.activatedAt).toBeNull();
    expect(await db.$count(dayStats)).toBe(0);
  });

  it("takes an entry back out of the registry when its payment is refunded", async () => {
    const claim = await taken();
    await activateClaim(db, paidEvent(claim.claimId, claim.providerRef), { now: paidAt });
    const result = await activateClaim(db, { ...paidEvent(claim.claimId, claim.providerRef), kind: "refunded" }, { now: new Date(paidAt.getTime() + 86_400_000) });

    expect(result).toMatchObject({ ok: true, outcome: "refunded" });
    const [row] = await db.select().from(claims);
    expect(row.status).toBe("refunded");
    const [day] = await db.select().from(dayStats);
    expect(day.claimedCount).toBe(0);
  });
});

describe("finding a claim in motion", () => {
  it("reads one by its id and by the provider's reference, with its payment beside it", async () => {
    const claim = await taken();
    const byId = await claimById(db, claim.claimId);
    expect(byId).toMatchObject({
      registryNumber: claim.registryNumber,
      date: "2027-03-14",
      minuteIndex: 581,
      status: "pending",
      stampedAt: null,
      paymentStatus: "created",
      providerRef: claim.providerRef,
    });
    expect(await claimByProviderRef(db, claim.providerRef)).toEqual(byId);

    await activateClaim(db, paidEvent(claim.claimId, claim.providerRef), { now: paidAt });
    const paid = await claimById(db, claim.claimId);
    expect(paid).toMatchObject({ status: "active", stampedAt: paidAt.toISOString(), paymentStatus: "succeeded", buyerEmail: "buyer@example.com" });
    expect(paid?.manageToken).toMatch(/^[0-9a-f]{32}$/);
  });

  it("finds nothing for an id or a reference it does not hold", async () => {
    expect(await claimById(db, "00000000-0000-0000-0000-000000000000")).toBeNull();
    expect(await claimByProviderRef(db, "ref_nothing")).toBeNull();
  });
});
