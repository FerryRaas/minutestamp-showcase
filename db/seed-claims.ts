import { eq, like, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

import { claims, dayStats } from "@/db/schema";
import { CERTIFICATE_LANGUAGES } from "@/lib/certificate/languages";
import { defaultOccasionsConfig } from "@/lib/occasions/catalogue";
import { defaultOccasionOn } from "@/lib/occasions/resolve";
import { addDays } from "@/lib/pricing/date";
import { MINUTES_PER_DAY, minuteIndexToClock } from "@/lib/pricing/minute";
import { dateBandOf, isClaimableDate, price } from "@/lib/pricing/price";
import type { CalendarDate } from "@/lib/pricing/types";
import { priceReasonRow } from "@/lib/claims/create";

// Entries for a registry that has only just opened.
// Every row it writes carries an MS-DEV-
// registry number, the same mark the generated claims of M1 wear, so the whole seed can be
// found and removed with one statement before the registry opens for real.

export const DEMO_REGISTRY_PREFIX = "MS-DEV-";

const NAMES = [
  "M. Okafor", "L. Brandt", "S. Ferreira", "J. Nakamura", "R. Haddad", "E. Novak",
  "A. Lindqvist", "T. Mensah", "Łukasz Nowak", "Zoë Brontë",
  "ليلى الحداد", "عمر الخطيب", "سارة وعمر", "عائلة الحداد",
];

const MESSAGES: (string | null)[] = [null, null, null, "For the first morning.", "Still here.", "The minute it began."];

const CHOSEN_OCCASIONS = [...defaultOccasionsConfig.personal, ...defaultOccasionsConfig.buyerDated].map((occasion) => occasion.id);

/** mulberry32, as the generated claims use: a date always gets the same entries. */
function generator(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T,>(random: () => number, values: readonly T[]): T => values[Math.floor(random() * values.length)];

/** The dates a visitor is most likely to open: today and the days around it, and the marquee ones. */
export function demoDates(today: CalendarDate): CalendarDate[] {
  const around = [0, 1, 2, 7, 30, -1].map((days) => addDays(today, days));
  const notable = ["2027-01-01", "2027-02-14", "2027-03-14", "2027-07-04", "2027-12-25", "1987-06-03"];
  return [...new Set([...around, ...notable])].filter((date) => isClaimableDate(date, today));
}

export type DemoSeedResult = { readonly dates: number; readonly claims: number };

/** Removes every seeded entry, leaving real ones alone. */
export async function clearDemoClaims<T extends PgQueryResultHKT>(db: PgDatabase<T>): Promise<number> {
  const removed = await db
    .delete(claims)
    .where(like(claims.registryNumber, `${DEMO_REGISTRY_PREFIX}%`))
    .returning({ claimDate: claims.claimDate });

  for (const date of new Set(removed.map((row) => row.claimDate))) {
    const [{ left }] = await db
      .select({ left: sql<number>`count(*)::int` })
      .from(claims)
      .where(sql`${claims.claimDate} = ${date} and ${claims.status} = 'active'`);
    await db.update(dayStats).set({ claimedCount: left, updatedAt: new Date() }).where(eq(dayStats.claimDate, date));
  }
  return removed.length;
}

/**
 * Writes a few entries on each of `demoDates`, as active claims with their day counts, and
 * replaces any it wrote before. `today` prices them; nothing here reads the clock itself.
 */
export async function seedDemoClaims<T extends PgQueryResultHKT>(
  db: PgDatabase<T>,
  { today, now = new Date(), seed = 0x4d53 }: { today: CalendarDate; now?: Date; seed?: number },
): Promise<DemoSeedResult> {
  await clearDemoClaims(db);
  const dates = demoDates(today);
  let written = 0;

  for (const [index, date] of dates.entries()) {
    const random = generator(seed + index * 7919);
    const count = 4 + Math.floor(random() * 9);
    const minutes = new Set<number>();
    while (minutes.size < count) minutes.add(Math.floor(random() * MINUTES_PER_DAY));

    const rows = [...minutes].sort((a, b) => a - b).map((minuteIndex, position) => {
      const quote = price(date, minuteIndex, today);
      const stamped = new Date(now.getTime() - Math.floor(random() * 30) * 86_400_000);
      return {
        claimDate: date,
        minuteIndex,
        displayName: pick(random, NAMES),
        message: pick(random, MESSAGES),
        registryNumber: `${DEMO_REGISTRY_PREFIX}${date.replace(/-/g, "")}-${minuteIndexToClock(minuteIndex).replace(":", "")}`,
        status: "active",
        moderation: "approved",
        isFirstOnDate: position === 0,
        // Most registrants leave their name withheld; some choose to show it.
        namePublic: random() < 0.6,
        priceCents: quote.cents,
        priceReason: priceReasonRow(quote),
        proximityBand: quote.band,
        occasion: random() < 0.35 ? pick(random, CHOSEN_OCCASIONS) : (defaultOccasionOn(date)?.id ?? null),
        certificateLanguage: pick(random, CERTIFICATE_LANGUAGES),
        createdAt: stamped,
        activatedAt: stamped,
      };
    });

    await db.insert(claims).values(rows).onConflictDoNothing();
    const [{ active }] = await db
      .select({ active: sql<number>`count(*)::int` })
      .from(claims)
      .where(sql`${claims.claimDate} = ${date} and ${claims.status} = 'active'`);

    await db
      .insert(dayStats)
      .values({ claimDate: date, claimedCount: active, calendarBand: dateBandOf(date) })
      .onConflictDoUpdate({ target: dayStats.claimDate, set: { claimedCount: active, updatedAt: now } });
    written += rows.length;
  }

  return { dates: dates.length, claims: written };
}
