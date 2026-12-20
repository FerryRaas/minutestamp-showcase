import { sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

import { minutes } from "@/db/schema";
import { MINUTES_PER_DAY, minuteIndexToClock } from "@/lib/pricing/minute";
import { minuteBandOf } from "@/lib/pricing/price";

/**
 * Writes the 1440 canonical minutes, deriving label and band from the pricing config.
 * Safe to run on every migration: existing rows are updated in place, so a change to
 * the Pattern list reaches the table instead of drifting from it.
 *
 * Returns the number of rows the table holds afterwards.
 */
export async function seedMinutes<T extends PgQueryResultHKT>(db: PgDatabase<T>): Promise<number> {
  const rows = Array.from({ length: MINUTES_PER_DAY }, (_, minuteIndex) => ({
    minuteIndex,
    label: minuteIndexToClock(minuteIndex),
    band: minuteBandOf(minuteIndex),
  }));

  await db
    .insert(minutes)
    .values(rows)
    .onConflictDoUpdate({
      target: minutes.minuteIndex,
      set: { label: sql`excluded.label`, band: sql`excluded.band` },
    });

  const [result] = await db.select({ count: sql<number>`count(*)::int` }).from(minutes);
  return result?.count ?? 0;
}
