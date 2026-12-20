import { createHmac } from "node:crypto";

import { sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

import { rateLimits } from "@/db/schema";

// Rate limiting. One bored person with a script must not be able to
// hold a whole day's minutes in pending claims, or fill the privacy inbox.
//
// The counter lives in the database. A shared store would be the textbook answer, but that
// is another service to pay for and to be woken by; a novelty site can afford one small
// upsert on the few routes that write. Nothing that only reads is limited here: those are
// cached, and Vercel's own firewall is the place for a flood of them.

export type Budget = { readonly limit: number; readonly windowSeconds: number };

export type RateLimits = {
  readonly claims: Budget;
  readonly privacyRequests: Budget;
  /** A preview is drawn on the server, which costs a second of work; a person asks for a few. */
  readonly certificatePreviews: Budget;
};

/** Configuration, not constants (invariant 10). Generous for a person, tight for a script. */
export const defaultRateLimits: RateLimits = {
  claims: { limit: 12, windowSeconds: 3600 },
  privacyRequests: { limit: 5, windowSeconds: 3600 },
  certificatePreviews: { limit: 30, windowSeconds: 3600 },
};

export type BudgetResult = { readonly ok: true; readonly left: number } | { readonly ok: false; readonly retryAfterSeconds: number };

/**
 * Takes one from the caller's budget for this route. A fixed window: the first call starts
 * it, and the window is given back whole once it has passed.
 */
export async function takeFromBudget<T extends PgQueryResultHKT>(
  db: PgDatabase<T>,
  { key, budget, now = new Date() }: { key: string; budget: Budget; now?: Date },
): Promise<BudgetResult> {
  const windowStart = new Date(now.getTime() - budget.windowSeconds * 1000);

  // One statement: start a window, or count within the one that is running.
  const [row] = await db
    .insert(rateLimits)
    .values({ key, windowStart: now, count: 1 })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        windowStart: sql`case when ${rateLimits.windowStart} <= ${windowStart.toISOString()} then ${now.toISOString()}::timestamptz else ${rateLimits.windowStart} end`,
        count: sql`case when ${rateLimits.windowStart} <= ${windowStart.toISOString()} then 1 else ${rateLimits.count} + 1 end`,
      },
    })
    .returning({ count: rateLimits.count, windowStart: rateLimits.windowStart });

  if (row.count <= budget.limit) return { ok: true, left: budget.limit - row.count };

  const endsAt = row.windowStart.getTime() + budget.windowSeconds * 1000;
  return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((endsAt - now.getTime()) / 1000)) };
}

/** The caller, as far as the proxy in front of us can say. */
export function callerOf(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  return first || headers.get("x-real-ip") || "unknown";
}

/**
 * The caller as the record keeps it: a keyed fingerprint of their address, never the
 * address, which the privacy page promises. Keyed with the cron secret, the one server secret
 * every production deployment already carries, since an unkeyed hash of an IPv4 address is
 * undone by trying them all. Without it, on a development machine, the key is a fixed word.
 */
export function callerFingerprint(headers: Headers, env: Readonly<Record<string, string | undefined>> = process.env): string {
  return createHmac("sha256", env.CRON_SECRET || "development").update(callerOf(headers)).digest("hex").slice(0, 32);
}
