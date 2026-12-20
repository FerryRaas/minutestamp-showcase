import { and, eq, inArray, isNotNull, lt, ne, or } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

import { claims, privacyRequests, rateLimits } from "@/db/schema";
import { defaultPricingConfig, type PricingConfig } from "@/lib/pricing/config";

// How long the registry keeps what it is given.
// The privacy page states these, and the daily sweep enforces them, so the page is
// never a promise the registry is quietly breaking. What an entry records is kept while the
// entry exists, with the buyer's address and payment reference beside it for the receipt, a
// refund or a dispute; nothing below touches an entry.

export type Retention = {
  /** What was typed into a claim never paid for is erased this many days after its hold ends. */
  readonly unpaidClaimDays: number;
  /** An answered privacy request is deleted this many months after it arrived. */
  readonly privacyRequestMonths: number;
  /** A record that limits repeated attempts is deleted this many hours after its window began. */
  readonly rateLimitHours: number;
};

/** Configuration, not constants (invariant 10). */
export const defaultRetention: Retention = {
  unpaidClaimDays: 30,
  privacyRequestMonths: 12,
  rateLimitHours: 24,
};

function monthsBefore(now: Date, months: number): Date {
  const then = new Date(now);
  then.setUTCMonth(then.getUTCMonth() - months);
  return then;
}

export type RetentionOutcome = {
  readonly erasedClaims: number;
  readonly deletedRequests: number;
  readonly deletedRateLimits: number;
};

/** One pass of every period. Idempotent: a second pass the same day finds nothing left to do. */
export async function applyRetention<T extends PgQueryResultHKT>(
  db: PgDatabase<T>,
  {
    now = new Date(),
    retention = defaultRetention,
    pricing = defaultPricingConfig,
  }: { now?: Date; retention?: Retention; pricing?: PricingConfig } = {},
): Promise<RetentionOutcome> {
  // A claim's hold ends `hold_minutes` after it was taken; the days are counted from then.
  const unpaidBefore = new Date(now.getTime() - retention.unpaidClaimDays * 86_400_000 - pricing.lock.hold_minutes * 60_000);
  const erased = await db
    .update(claims)
    .set({ displayName: "", message: null, giftFrom: null, giftRecipientEmail: null })
    .where(
      and(
        eq(claims.status, "expired"),
        lt(claims.createdAt, unpaidBefore),
        or(ne(claims.displayName, ""), isNotNull(claims.message), isNotNull(claims.giftFrom), isNotNull(claims.giftRecipientEmail)),
      ),
    )
    .returning({ id: claims.id });

  const deletedRequests = await db
    .delete(privacyRequests)
    .where(and(inArray(privacyRequests.status, ["done", "declined"]), lt(privacyRequests.createdAt, monthsBefore(now, retention.privacyRequestMonths))))
    .returning({ id: privacyRequests.id });

  const deletedRateLimits = await db
    .delete(rateLimits)
    .where(lt(rateLimits.windowStart, new Date(now.getTime() - retention.rateLimitHours * 3_600_000)))
    .returning({ key: rateLimits.key });

  return { erasedClaims: erased.length, deletedRequests: deletedRequests.length, deletedRateLimits: deletedRateLimits.length };
}
