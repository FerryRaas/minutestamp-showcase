import { and, eq, ne, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

import { claims, dayStats, payments } from "@/db/schema";
import type { PaymentEvent } from "@/lib/payments/provider";
import { dateBandOf } from "@/lib/pricing/price";
import type { CalendarDate } from "@/lib/pricing/types";

// What a payment does to a claim.
//
// Invariant 5: a claim goes active here and nowhere else, from the payment webhook, never
// from the browser's redirect, which can be missed. Handling is idempotent on the
// provider's reference, since a provider may deliver the same event twice. Invariant 8:
// the day's row is made on the first entry of that date, never before. Invariant 9: a name
// still waits for a person, whatever the payment did.

export type ActivationOutcome = "activated" | "already" | "released" | "refunded";

export type ActivationResult =
  | {
      readonly ok: true;
      readonly outcome: ActivationOutcome;
      readonly claimId: string;
      readonly registryNumber: string;
      readonly date: CalendarDate;
      readonly minuteIndex: number;
    }
  /** `minute-taken` is the one case where money must go back: the hold ran out first. */
  | { readonly ok: false; readonly reason: "unknown-payment" | "minute-taken" };

/** The day's count, made or corrected from the entries themselves rather than nudged. */
async function countDay(tx: PgDatabase<PgQueryResultHKT>, date: CalendarDate, now: Date): Promise<void> {
  const [{ active }] = await tx
    .select({ active: sql<number>`count(*)::int` })
    .from(claims)
    .where(and(eq(claims.claimDate, date), eq(claims.status, "active")));

  await tx
    .insert(dayStats)
    .values({ claimDate: date, claimedCount: active, calendarBand: dateBandOf(date) })
    .onConflictDoUpdate({ target: dayStats.claimDate, set: { claimedCount: active, updatedAt: now } });
}

export async function activateClaim<T extends PgQueryResultHKT>(
  db: PgDatabase<T>,
  event: PaymentEvent,
  { now = new Date() }: { now?: Date } = {},
): Promise<ActivationResult> {
  return db.transaction(async (tx) => {
    const [payment] = await tx.select().from(payments).where(eq(payments.providerRef, event.providerRef)).limit(1);
    if (payment === undefined) return { ok: false, reason: "unknown-payment" };

    const [claim] = await tx.select().from(claims).where(eq(claims.paymentId, payment.id)).limit(1);
    if (claim === undefined) return { ok: false, reason: "unknown-payment" };
    const named = { claimId: claim.id, registryNumber: claim.registryNumber, date: claim.claimDate, minuteIndex: claim.minuteIndex };

    if (event.kind === "failed") {
      await tx.update(payments).set({ status: "failed", raw: event.raw }).where(eq(payments.id, payment.id));
      if (claim.status === "pending") {
        await tx.update(claims).set({ status: "expired" }).where(eq(claims.id, claim.id));
      }
      return { ok: true, outcome: "released", ...named };
    }

    if (event.kind === "refunded") {
      await tx.update(payments).set({ status: "refunded", raw: event.raw }).where(eq(payments.id, payment.id));
      await tx.update(claims).set({ status: "refunded" }).where(eq(claims.id, claim.id));
      await countDay(tx, claim.claimDate, now);
      return { ok: true, outcome: "refunded", ...named };
    }

    // Paid. The same delivery twice changes nothing the second time.
    if (claim.status === "active") {
      if (payment.status !== "succeeded") {
        await tx.update(payments).set({ status: "succeeded", raw: event.raw }).where(eq(payments.id, payment.id));
      }
      return { ok: true, outcome: "already", ...named };
    }

    // The hold may have run out while the payment was in flight; the minute is only lost
    // if somebody else has it now.
    const [{ others }] = await tx
      .select({ others: sql<number>`count(*)::int` })
      .from(claims)
      .where(
        and(
          eq(claims.claimDate, claim.claimDate),
          eq(claims.minuteIndex, claim.minuteIndex),
          ne(claims.id, claim.id),
          sql`${claims.status} in ('pending', 'active')`,
        ),
      );
    if (others > 0) {
      await tx.update(payments).set({ status: "succeeded", raw: event.raw }).where(eq(payments.id, payment.id));
      return { ok: false, reason: "minute-taken" };
    }

    // The first entry of its date is the one no other entry came before.
    const [{ earlier }] = await tx
      .select({ earlier: sql<number>`count(*)::int` })
      .from(claims)
      .where(and(eq(claims.claimDate, claim.claimDate), eq(claims.status, "active"), ne(claims.id, claim.id)));

    await tx.update(payments).set({ status: "succeeded", raw: event.raw, buyerEmail: event.buyerEmail }).where(eq(payments.id, payment.id));
    await tx
      .update(claims)
      .set({ status: "active", activatedAt: now, isFirstOnDate: earlier === 0 })
      .where(eq(claims.id, claim.id));
    await countDay(tx, claim.claimDate, now);

    return { ok: true, outcome: "activated", ...named };
  });
}
