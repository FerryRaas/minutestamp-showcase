import { and, asc, desc, eq, gte, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

import { events } from "@/db/schema";

// What happened, counted on our own server.
//
// The one number that decides this product's future is paid claims against claims started,
// and that can be counted where the claims are, with no third party, no script in the
// visitor's browser, no consent question and no cost. What goes in the log is what a claim
// was — its minute, its price, the site that sent the visitor — never who made it.

export type EventKind =
  | "claim.created"
  | "claim.paid"
  | "claim.expired"
  | "claim.refunded"
  | "name.approved"
  | "name.refused"
  | "anniversary.sent";

/** The host a visitor arrived from, without the path or anything in it. */
export function refererHost(referer: string | null): string {
  if (referer === null) return "none";
  try {
    return new URL(referer).hostname.replace(/^www\./, "");
  } catch {
    return "none";
  }
}

/** Writes one line. Never throws: measuring must not break what it measures. */
export async function logEvent<T extends PgQueryResultHKT>(
  db: PgDatabase<T>,
  { kind, minuteIndex, payload, now = new Date() }: { kind: EventKind; minuteIndex?: number; payload?: Record<string, unknown>; now?: Date },
): Promise<void> {
  try {
    await db.insert(events).values({ kind, minuteIndex: minuteIndex ?? null, payload: payload ?? null, createdAt: now });
  } catch (error) {
    console.error("an event could not be logged:", error instanceof Error ? error.message : error);
  }
}

export type Funnel = {
  readonly days: number;
  readonly started: number;
  readonly paid: number;
  /** Paid against started, 0 when nothing was started. */
  readonly conversion: number;
  readonly centsPaid: number;
  readonly sources: readonly { readonly from: string; readonly started: number }[];
};

export async function funnelSince<T extends PgQueryResultHKT>(
  db: PgDatabase<T>,
  { days, now = new Date() }: { days: number; now?: Date },
): Promise<Funnel> {
  const since = new Date(now.getTime() - days * 86_400_000);
  const from = sql<string>`coalesce(${events.payload}->>'from', 'none')`;
  const counted = sql<number>`count(*)::int`;

  const [totals] = await db
    .select({
      started: sql<number>`count(*) filter (where ${events.kind} = 'claim.created')::int`,
      paid: sql<number>`count(*) filter (where ${events.kind} = 'claim.paid')::int`,
      centsPaid: sql<number>`coalesce(sum((${events.payload}->>'priceCents')::int) filter (where ${events.kind} = 'claim.paid'), 0)::int`,
    })
    .from(events)
    .where(gte(events.createdAt, since));

  const sources = await db
    .select({ from, started: counted })
    .from(events)
    .where(and(eq(events.kind, "claim.created"), gte(events.createdAt, since)))
    .groupBy(from)
    .orderBy(desc(counted), asc(from))
    .limit(20);

  return {
    days,
    started: totals.started,
    paid: totals.paid,
    conversion: totals.started === 0 ? 0 : totals.paid / totals.started,
    centsPaid: totals.centsPaid,
    sources,
  };
}
