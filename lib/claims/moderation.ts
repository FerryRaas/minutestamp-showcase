import { timingSafeEqual } from "node:crypto";

import { and, asc, eq, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

import { claims, dayStats, payments } from "@/db/schema";
import { entryPath, formatNotation } from "@/lib/notation";
import { dateBandOf } from "@/lib/pricing/price";
import type { CalendarDate } from "@/lib/pricing/types";

// The moderation queue: nothing a visitor types
// reaches a public page until a person has read it. Only what someone will actually read
// is in it: a registrant who asked for no name in public has nothing waiting on a reader.
//
// Refusing a name takes the entry back out of the registry, which releases its minute.
// That is what the Review step promised the buyer and what the payments spec requires
// (disclosure 5): a name that is not approved is refunded in full. The money itself goes
// back through the provider, by hand, until that is automated.

/** The shortest key the queue will open for: a guess must not be cheap. */
export const MODERATION_KEY_LENGTH = 24;

/**
 * The queue is the owner's alone, and there are no accounts until M4, so its address is
 * its key: `/moderation/<MODERATION_KEY>`. Without one set, the page does not exist.
 */
export function moderationKeyMatches(key: string, env: Readonly<Record<string, string | undefined>> = process.env): boolean {
  const expected = env.MODERATION_KEY;
  if (expected === undefined || expected.length < MODERATION_KEY_LENGTH) return false;
  const given = Buffer.from(key);
  const wanted = Buffer.from(expected);
  return given.length === wanted.length && timingSafeEqual(given, wanted);
}

export type ModerationItem = {
  readonly claimId: string;
  readonly registryNumber: string;
  readonly notation: string;
  readonly path: string;
  readonly date: CalendarDate;
  readonly minuteIndex: number;
  readonly displayName: string;
  readonly message: string | null;
  readonly certificateLanguage: string;
  /**
   * The site's language the name was typed on: the owner reads every name, and one
   * typed on a French or a Spanish page may be in that language.
   */
  readonly siteLanguage: string;
  readonly stampedAt: string | null;
  /**
   * The provider's own reference for the payment, so a refusal can be refunded. Refusing a
   * name promises the buyer their money back, and the refund itself
   * is made by hand in the provider's dashboard — which cannot be found without this.
   */
  readonly paymentRef: string | null;
};

export async function moderationQueue<T extends PgQueryResultHKT>(db: PgDatabase<T>, limit = 100): Promise<ModerationItem[]> {
  const rows = await db
    .select({
      claimId: claims.id,
      registryNumber: claims.registryNumber,
      date: claims.claimDate,
      minuteIndex: claims.minuteIndex,
      displayName: claims.displayName,
      message: claims.message,
      certificateLanguage: claims.certificateLanguage,
      siteLanguage: claims.siteLanguage,
      activatedAt: claims.activatedAt,
      paymentRef: payments.providerRef,
    })
    .from(claims)
    .leftJoin(payments, eq(claims.paymentId, payments.id))
    .where(and(eq(claims.status, "active"), eq(claims.moderation, "pending"), eq(claims.namePublic, true)))
    .orderBy(asc(claims.activatedAt), asc(claims.registryNumber))
    .limit(limit);

  return rows.map(({ activatedAt, ...row }) => ({
    ...row,
    notation: formatNotation(row.date, row.minuteIndex),
    path: entryPath(row.date, row.minuteIndex),
    stampedAt: activatedAt === null ? null : activatedAt.toISOString(),
  }));
}

export type ModerationDecision = "approve" | "refuse";

export type ModerationResult =
  | {
      readonly ok: true;
      readonly decision: ModerationDecision;
      readonly registryNumber: string;
      readonly date: CalendarDate;
      readonly minuteIndex: number;
    }
  | { readonly ok: false; readonly reason: "not-found" | "already-decided" };

export async function decideOnName<T extends PgQueryResultHKT>(
  db: PgDatabase<T>,
  { claimId, decision, now = new Date() }: { claimId: string; decision: ModerationDecision; now?: Date },
): Promise<ModerationResult> {
  return db.transaction(async (tx) => {
    const [claim] = await tx.select().from(claims).where(eq(claims.id, claimId)).limit(1);
    if (claim === undefined) return { ok: false, reason: "not-found" };
    if (claim.moderation !== "pending") return { ok: false, reason: "already-decided" };

    const named = { registryNumber: claim.registryNumber, date: claim.claimDate, minuteIndex: claim.minuteIndex };

    if (decision === "approve") {
      await tx.update(claims).set({ moderation: "approved" }).where(eq(claims.id, claimId));
      return { ok: true, decision, ...named };
    }

    await tx.update(claims).set({ moderation: "rejected", status: "refunded" }).where(eq(claims.id, claimId));
    const [{ active }] = await tx
      .select({ active: sql<number>`count(*)::int` })
      .from(claims)
      .where(and(eq(claims.claimDate, claim.claimDate), eq(claims.status, "active")));
    await tx
      .insert(dayStats)
      .values({ claimDate: claim.claimDate, claimedCount: active, calendarBand: dateBandOf(claim.claimDate) })
      .onConflictDoUpdate({ target: dayStats.claimDate, set: { claimedCount: active, updatedAt: now } });

    return { ok: true, decision, ...named };
  });
}
