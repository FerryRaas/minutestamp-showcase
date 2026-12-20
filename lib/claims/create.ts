import { and, eq, lt } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

import { claims, payments } from "@/db/schema";
import type { ClaimInput } from "@/lib/claims/input";
import { formatLongDate } from "@/lib/day/header";
import { fill } from "@/lib/i18n/copy";
import { CLAIM } from "@/lib/i18n/copy/claim";
import { localePath } from "@/lib/i18n/paths";
import { entryPath } from "@/lib/notation";
import type { PaymentProvider } from "@/lib/payments/provider";
import { defaultPricingConfig, type PricingConfig } from "@/lib/pricing/config";
import { minuteIndexToClock } from "@/lib/pricing/minute";
import { price } from "@/lib/pricing/price";
import type { CalendarDate, PriceQuote } from "@/lib/pricing/types";

// Taking a claim.
//
// The pending row and the checkout session are taken in one transaction, never "check then
// charge": the row is what holds the minute, and the partial unique index is what refuses a
// second one (invariant 1). The price is the resolver's, locked as the row is written and
// never recomputed after (invariants 3 and 4). Nothing here makes a claim active; only the
// payment webhook does (invariant 5). `day_stats` is untouched until then (invariant 8).

/** Postgres' code for a unique violation. */
const UNIQUE_VIOLATION = "23505";

/** The partial unique index that holds a minute, by the name the database knows it by. */
const MINUTE_HELD_INDEX = "claims_unique_active";

export type TakenClaim = {
  readonly claimId: string;
  readonly registryNumber: string;
  readonly priceCents: number;
  readonly currency: string;
  /** When the hold on the minute, and the price with it, runs out. */
  readonly heldUntil: Date;
  readonly checkoutUrl: string;
};

export type TakeClaimResult = { readonly ok: true; readonly claim: TakenClaim } | { readonly ok: false; readonly reason: "taken" };

/** `standard minute, standard date, approaching`: why the row costs what it costs. */
export function priceReasonRow(quote: PriceQuote): string {
  return `${quote.reason.minute_band.replace("_", " ")} minute, ${quote.reason.date_band} date, ${quote.band}`;
}

/** Reads a field off a Postgres error, through however many wrappers a driver adds. */
function pgField(error: unknown, field: "code" | "constraint"): string | undefined {
  let current: unknown = error;
  while (typeof current === "object" && current !== null) {
    if (field in current) {
      const value: unknown = (current as Record<string, unknown>)[field];
      if (typeof value === "string") return value;
    }
    current = "cause" in current ? current.cause : undefined;
  }
  return undefined;
}

/**
 * Whether a failed insert means what the buyer is about to be told: that the minute is
 * held. Only the partial unique index says that (invariant 1). A collision on any other
 * constraint is our fault, not the minute's — the registry number, the manage token — and
 * telling a buyer their free minute was just taken would hide it behind a plausible lie.
 * That happened on the live site, so this reads the constraint by name.
 */
function minuteIsHeld(error: unknown): boolean {
  return pgField(error, "code") === UNIQUE_VIOLATION && pgField(error, "constraint") === MINUTE_HELD_INDEX;
}

export async function takeClaim<T extends PgQueryResultHKT>(
  db: PgDatabase<T>,
  claim: ClaimInput,
  {
    provider,
    today,
    now = new Date(),
    site,
    config = defaultPricingConfig,
  }: {
    provider: PaymentProvider;
    /** The registry's today, Anywhere on Earth (invariant 3: never read the clock inside pricing). */
    today: CalendarDate;
    now?: Date;
    site: URL;
    config?: PricingConfig;
  },
): Promise<TakeClaimResult> {
  const quote = price(claim.date, claim.minuteIndex, today, config);
  const heldUntil = new Date(now.getTime() + config.lock.hold_minutes * 60_000);
  const clock = minuteIndexToClock(claim.minuteIndex);

  try {
    return await db.transaction(async (tx) => {
      // A hold that has run out releases its minute here, so an abandoned checkout never
      // keeps a minute waiting for the job that sweeps them up.
      await tx
        .update(claims)
        .set({ status: "expired" })
        .where(
          and(
            eq(claims.claimDate, claim.date),
            eq(claims.minuteIndex, claim.minuteIndex),
            eq(claims.status, "pending"),
            lt(claims.createdAt, new Date(now.getTime() - config.lock.hold_minutes * 60_000)),
          ),
        );

      const [row] = await tx
        .insert(claims)
        .values({
          claimDate: claim.date,
          minuteIndex: claim.minuteIndex,
          displayName: claim.displayName,
          message: claim.message,
          namePublic: claim.namePublic,
          messagePublic: claim.messagePublic,
          anniversaryOptIn: claim.anniversary,
          occasion: claim.occasion,
          certificateLanguage: claim.certificateLanguage,
          isGift: claim.isGift,
          giftFrom: claim.giftFrom,
          siteLanguage: claim.siteLanguage,
          priceCents: quote.cents,
          priceReason: priceReasonRow(quote),
          proximityBand: quote.band,
          createdAt: now,
        })
        .returning({ id: claims.id, registryNumber: claims.registryNumber, currency: claims.currency });

      // Asked for in the same transaction as the row that holds the minute. The buyer leaves
      // and comes back in the language they claimed in.
      const language = claim.siteLanguage;
      const session = await provider.createCheckout({
        reference: row.id,
        amountCents: quote.cents,
        currency: row.currency,
        description: fill(CLAIM[language].description, { time: clock, date: formatLongDate(claim.date, language), number: row.registryNumber }),
        successUrl: new URL(localePath(language, `/claim/done/${row.id}`), site).href,
        cancelUrl: new URL(localePath(language, entryPath(claim.date, claim.minuteIndex)), site).href,
        language,
      });

      const [payment] = await tx
        .insert(payments)
        .values({
          provider: provider.name,
          providerRef: session.providerRef,
          amountCents: quote.cents,
          currency: row.currency,
          status: "created",
          createdAt: now,
        })
        .returning({ id: payments.id });
      await tx.update(claims).set({ paymentId: payment.id }).where(eq(claims.id, row.id));

      return {
        ok: true,
        claim: {
          claimId: row.id,
          registryNumber: row.registryNumber,
          priceCents: quote.cents,
          currency: row.currency,
          heldUntil,
          checkoutUrl: session.url,
        },
      } satisfies TakeClaimResult;
    });
  } catch (error) {
    if (minuteIsHeld(error)) return { ok: false, reason: "taken" };
    throw error;
  }
}

/**
 * The sweep the scheduled job runs: every hold that has run out releases
 * its minute. Taking a claim expires the one minute it wants as well, so this is a backstop,
 * not the only thing standing between an abandoned checkout and a stuck minute. Returns
 * every claim it released, so the caller can refresh those days.
 */
export async function expirePendingClaims<T extends PgQueryResultHKT>(
  db: PgDatabase<T>,
  { now = new Date(), config = defaultPricingConfig }: { now?: Date; config?: PricingConfig } = {},
): Promise<{ id: string; claimDate: CalendarDate }[]> {
  return db
    .update(claims)
    .set({ status: "expired" })
    .where(and(eq(claims.status, "pending"), lt(claims.createdAt, new Date(now.getTime() - config.lock.hold_minutes * 60_000))))
    .returning({ id: claims.id, claimDate: claims.claimDate });
}

