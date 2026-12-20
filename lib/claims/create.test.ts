import type { PGlite } from "@electric-sql/pglite";
import { eq, sql } from "drizzle-orm";
import type { PgliteDatabase } from "drizzle-orm/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { claims, payments } from "@/db/schema";
import { createTestDatabase, testClaim } from "@/db/testing";
import { expirePendingClaims, takeClaim } from "@/lib/claims/create";
import { claimById } from "@/lib/claims/lookup";
import type { ClaimInput } from "@/lib/claims/input";
import { createFakePaymentProvider } from "@/lib/payments/fake";
import type { CheckoutRequest, CheckoutSession, PaymentProvider } from "@/lib/payments/provider";
import { defaultPricingConfig } from "@/lib/pricing/config";
import { price } from "@/lib/pricing/price";

// From the data model spec (Concurrency) and the invariants: the pending row and the
// checkout session are taken in one transaction, never "check then charge"; the price is
// locked as it is taken (invariant 4); nothing here ever makes a claim active (invariant 5);
// and the minute's uniqueness is the partial index's to enforce, not this code's
// (invariant 1). These run against a real Postgres, so that index is the one under test.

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
});

const today = "2026-09-19";
const now = new Date("2026-09-19T13:00:00.000Z");
const site = new URL("https://minutestamp.example");

const input: ClaimInput = {
  date: "2027-03-14",
  minuteIndex: 581,
  displayName: "M. Okafor",
  message: "For the morning it began.",
  namePublic: true, messagePublic: true,
  anniversary: false,
  occasion: "birth",
  certificateLanguage: "en",
  isGift: false,
  giftFrom: null,
  siteLanguage: "en",
};

function take(claim: Partial<ClaimInput> = {}, options: { provider?: PaymentProvider; at?: Date } = {}) {
  return takeClaim(db, { ...input, ...claim }, {
    provider: options.provider ?? createFakePaymentProvider({ secret: "test-secret", site }),
    today,
    now: options.at ?? now,
    site,
  });
}

/** A provider that records what it was asked for, to show the claim is taken with it. */
function recordingProvider(): PaymentProvider & { requests: CheckoutRequest[] } {
  const requests: CheckoutRequest[] = [];
  return {
    name: "recording",
    requests,
    async createCheckout(request): Promise<CheckoutSession> {
      requests.push(request);
      return { providerRef: `rec_${requests.length}`, url: `${site.origin}/pay/${requests.length}` };
    },
    async readEvent() {
      return null;
    },
  };
}

describe("taking a claim", () => {
  it("writes one pending row with the price locked, and a payment beside it", async () => {
    const provider = recordingProvider();
    const result = await take({}, { provider });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const [row] = await db.select().from(claims);
    expect(row).toMatchObject({
      claimDate: "2027-03-14",
      minuteIndex: 581,
      displayName: "M. Okafor",
      message: "For the morning it began.",
      namePublic: true, messagePublic: true,
      anniversaryOptIn: false,
      occasion: "birth",
      certificateLanguage: "en",
      status: "pending",
      moderation: "pending",
      currency: "USD",
    });
    // Invariant 5: nothing but the webhook makes a claim active, and the stamp time waits for it.
    expect(row.activatedAt).toBeNull();
    // Invariant 4: the price is the resolver's, as of the day it was taken.
    expect(row.priceCents).toBe(price("2027-03-14", 581, today).cents);
    expect(row.priceReason).toBe("standard minute, standard date, approaching");
    expect(row.proximityBand).toBe("approaching");
    expect(row.registryNumber).toMatch(/^MS-\d{6}$/);

    const [payment] = await db.select().from(payments);
    expect(payment).toMatchObject({ provider: "recording", providerRef: "rec_1", amountCents: row.priceCents, currency: "USD", status: "created" });
    expect(row.paymentId).toBe(payment.id);

    // The checkout is asked for in the same breath as the row, and names what it is for.
    expect(provider.requests).toHaveLength(1);
    expect(provider.requests[0]).toMatchObject({ reference: row.id, amountCents: row.priceCents, currency: "USD" });
    expect(provider.requests[0].description).toContain("09:41");
    expect(provider.requests[0].successUrl).toContain(row.id);

    expect(result.claim).toMatchObject({ registryNumber: row.registryNumber, priceCents: row.priceCents, checkoutUrl: provider.requests[0] && `${site.origin}/pay/1` });
    expect(result.claim.heldUntil.getTime() - now.getTime()).toBe(defaultPricingConfig.lock.hold_minutes * 60_000);
  });

  // A claim taken on the Arabic site records it, and its buyer leaves and comes back in Arabic.
  it("keeps the site's language, and sends an Arabic buyer out and back to Arabic pages", async () => {
    const provider = recordingProvider();
    const result = await take({ siteLanguage: "ar" }, { provider });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const [row] = await db.select().from(claims);
    expect(row.siteLanguage).toBe("ar");
    const [request] = provider.requests;
    expect(request.language).toBe("ar");
    expect(request.successUrl).toBe(`${site.origin}/ar/claim/done/${row.id}`);
    expect(request.cancelUrl).toBe(`${site.origin}/ar/minute/2027-03-14/09:41`);
    expect(request.description).toBe(`الدقيقة 09:41 من يوم 14 مارس 2027، القيد ${row.registryNumber}`);
  });

  // A gift is kept with its claim, and read back by the pages that show its card.
  it("keeps a gift and who it is from, and reads them back", async () => {
    const result = await take({ isGift: true, giftFrom: "Mum and Dad" });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const [row] = await db.select().from(claims);
    expect(row).toMatchObject({ isGift: true, giftFrom: "Mum and Dad" });
    expect(await claimById(db, row.id)).toMatchObject({ isGift: true, giftFrom: "Mum and Dad" });
  });

  it("keeps a claim that is not a gift as none", async () => {
    await take();
    const [row] = await db.select().from(claims);
    expect(row).toMatchObject({ isGift: false, giftFrom: null });
  });

  // Invariant 1, enforced by the partial unique index, not by this code.
  it("refuses a minute another claim is holding, and charges nothing for it", async () => {
    const provider = recordingProvider();
    expect((await take({}, { provider })).ok).toBe(true);
    const second = await take({ displayName: "Someone else" }, { provider });

    expect(second).toEqual({ ok: false, reason: "taken" });
    expect(await db.$count(claims)).toBe(1);
    expect(provider.requests).toHaveLength(1);
  });

  it("refuses a minute that is already an entry", async () => {
    await db.insert(claims).values(testClaim({ claimDate: "2027-03-14", minuteIndex: 581, status: "active" }));
    expect(await take()).toEqual({ ok: false, reason: "taken" });
  });

  // Found on the live site. The registry sequence had been left pointing at a number
  // an entry already held, so the very next claim broke on `claims_registry_number_unique`
  // — and the buyer was told the minute had just been taken, for a minute that was free.
  // Only the partial index means taken. Every other collision is ours, and must be seen.
  it("does not call a minute taken when the collision was something else entirely", async () => {
    await db.insert(claims).values(testClaim({ claimDate: "1999-01-01", minuteIndex: 1, registryNumber: "MS-000001" }));
    await db.execute(sql`select setval('registry_number_seq', 1, false)`);

    await expect(take()).rejects.toThrow();
    expect(await db.$count(claims)).toBe(1);
  });

  it("lets a minute go once its hold has run out, without waiting for the job", async () => {
    const holdMs = defaultPricingConfig.lock.hold_minutes * 60_000;
    expect((await take()).ok).toBe(true);
    const abandoned = new Date(now.getTime() + holdMs + 1_000);

    const second = await take({ displayName: "The next one" }, { at: abandoned });
    expect(second.ok).toBe(true);

    const rows = await db.select({ status: claims.status, name: claims.displayName }).from(claims).orderBy(claims.createdAt);
    expect(rows).toEqual([
      { status: "expired", name: "M. Okafor" },
      { status: "pending", name: "The next one" },
    ]);
  });

  it("holds the minute for the whole window, even a minute before it ends", async () => {
    expect((await take()).ok).toBe(true);
    const nearlyOut = new Date(now.getTime() + (defaultPricingConfig.lock.hold_minutes - 1) * 60_000);
    expect(await take({ displayName: "Too early" }, { at: nearlyOut })).toEqual({ ok: false, reason: "taken" });
  });

  it("gives every claim its own registry number", async () => {
    const taken = [];
    for (const minuteIndex of [0, 1, 2]) taken.push(await take({ minuteIndex }));
    const numbers = taken.flatMap((result) => (result.ok ? [result.claim.registryNumber] : []));
    expect(new Set(numbers).size).toBe(3);
  });

  it("counts nothing towards the day until the payment lands", async () => {
    await take();
    const [{ days }] = await db.select({ days: sql<number>`count(*)::int` }).from(sql`day_stats`);
    expect(days).toBe(0);
  });

  it("leaves nothing behind when the provider fails", async () => {
    const failing: PaymentProvider = {
      name: "failing",
      async createCheckout() {
        throw new Error("the provider is down");
      },
      async readEvent() {
        return null;
      },
    };
    await expect(take({}, { provider: failing })).rejects.toThrow(/provider is down/);
    expect(await db.$count(claims)).toBe(0);
    expect(await db.$count(payments)).toBe(0);
  });

  it("keeps the price it was taken at when the date later moves up a step", async () => {
    const result = await take({ minuteIndex: 100 });
    expect(result.ok).toBe(true);
    const [row] = await db.select().from(claims).where(eq(claims.minuteIndex, 100));
    const later = price("2027-03-14", 100, "2027-03-01");
    expect(later.cents).toBeGreaterThan(row.priceCents);
    // Nothing recomputes it: the row is what the buyer pays (invariant 4).
    expect(row.priceCents).toBe(price("2027-03-14", 100, today).cents);
  });
});

describe("the sweep of holds that ran out", () => {
  it("releases every minute whose hold has passed, and leaves the rest", async () => {
    const holdMs = defaultPricingConfig.lock.hold_minutes * 60_000;
    await take({ minuteIndex: 10 });
    await take({ minuteIndex: 11 }, { at: new Date(now.getTime() + holdMs) });
    await db.insert(claims).values(testClaim({ claimDate: "2027-03-14", minuteIndex: 12, status: "active" }));

    const swept = await expirePendingClaims(db, { now: new Date(now.getTime() + holdMs + 1_000) });

    expect(swept.map((claim) => claim.claimDate)).toEqual(["2027-03-14"]);
    const rows = await db.select({ minuteIndex: claims.minuteIndex, status: claims.status }).from(claims).orderBy(claims.minuteIndex);
    expect(rows).toEqual([
      { minuteIndex: 10, status: "expired" },
      { minuteIndex: 11, status: "pending" },
      { minuteIndex: 12, status: "active" },
    ]);
  });
});
