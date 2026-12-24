import { and, asc, between, desc, eq, inArray, or, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

import { claims, dayStats } from "@/db/schema";
import { CERTIFICATE_LANGUAGES, type CertificateLanguage } from "@/lib/certificate/languages";
import type { ClaimRecord, ClaimsSource, HeldStatus } from "@/lib/registry/source";

const HELD_STATUSES: HeldStatus[] = ["pending", "active"];

const RECORD_COLUMNS = {
  status: claims.status,
  registryNumber: claims.registryNumber,
  displayName: claims.displayName,
  message: claims.message,
  moderation: claims.moderation,
  isFirstOnDate: claims.isFirstOnDate,
  certificateUrl: claims.certificateUrl,
  stampedAt: sql<Date>`coalesce(${claims.activatedAt}, ${claims.createdAt})`.mapWith(claims.createdAt),
  occasion: claims.occasion,
  certificateLanguage: claims.certificateLanguage,
  namePublic: claims.namePublic,
  messagePublic: claims.messagePublic,
};

/** A claim as the database returns it, before its types are narrowed. */
type RecordRow = Omit<ClaimRecord, "status" | "stampedAt" | "certificateLanguage"> & {
  readonly status: string;
  readonly stampedAt: Date;
  readonly certificateLanguage: string;
};

function asHeldStatus(status: string): HeldStatus {
  if (status === "pending" || status === "active") return status;
  throw new Error(`claim status ${JSON.stringify(status)} does not hold a minute`);
}

/** The database's check constraint allows only configured languages; this narrows the type. */
function asCertificateLanguage(language: string): CertificateLanguage {
  const known = CERTIFICATE_LANGUAGES.find((candidate) => candidate === language);
  if (known === undefined) throw new Error(`certificate language ${JSON.stringify(language)} is not configured`);
  return known;
}

function toRecord(row: RecordRow): ClaimRecord {
  return {
    ...row,
    status: asHeldStatus(row.status),
    stampedAt: row.stampedAt.toISOString(),
    certificateLanguage: asCertificateLanguage(row.certificateLanguage),
  };
}

export function createDatabaseClaimsSource<T extends PgQueryResultHKT>(
  db: PgDatabase<T>,
): ClaimsSource {
  return {
    async heldMinutes(date) {
      const rows = await db
        .select({ minuteIndex: claims.minuteIndex, status: claims.status })
        .from(claims)
        .where(and(eq(claims.claimDate, date), inArray(claims.status, HELD_STATUSES)))
        .orderBy(asc(claims.minuteIndex));
      return rows.map((row) => ({ minuteIndex: row.minuteIndex, status: asHeldStatus(row.status) }));
    },

    async claimedCount(date) {
      const [row] = await db
        .select({ claimedCount: dayStats.claimedCount })
        .from(dayStats)
        .where(eq(dayStats.claimDate, date));
      return row?.claimedCount ?? 0;
    },

    async claimedCounts(from, to) {
      const rows = await db
        .select({ claimDate: dayStats.claimDate, claimedCount: dayStats.claimedCount })
        .from(dayStats)
        .where(between(dayStats.claimDate, from, to));
      return new Map(rows.map((row) => [row.claimDate, row.claimedCount]));
    },

    async entryByRegistryNumber(registryNumber) {
      const [row] = await db
        .select({ ...RECORD_COLUMNS, claimDate: claims.claimDate, minuteIndex: claims.minuteIndex })
        .from(claims)
        .where(and(eq(claims.registryNumber, registryNumber), eq(claims.status, "active")))
        .limit(1);

      if (row === undefined) return null;
      const { claimDate, minuteIndex, ...record } = row;
      return { date: claimDate, minuteIndex, claim: toRecord(record) };
    },

    async heldClaim(date, minuteIndex) {
      const [row] = await db
        .select(RECORD_COLUMNS)
        .from(claims)
        .where(
          and(
            eq(claims.claimDate, date),
            eq(claims.minuteIndex, minuteIndex),
            inArray(claims.status, HELD_STATUSES),
          ),
        )
        .limit(1);

      return row === undefined ? null : toRecord(row);
    },

    async heldAmong(minutes) {
      // `or()` of nothing is no condition at all, which would list the whole registry.
      if (minutes.length === 0) return [];
      return db
        .select({ date: claims.claimDate, minuteIndex: claims.minuteIndex })
        .from(claims)
        .where(
          and(
            or(...minutes.map(({ date, minuteIndex }) => and(eq(claims.claimDate, date), eq(claims.minuteIndex, minuteIndex)))),
            inArray(claims.status, HELD_STATUSES),
          ),
        );
    },

    async recentEntries(limit) {
      const rows = await db
        .select({
          date: claims.claimDate,
          minuteIndex: claims.minuteIndex,
          occasion: claims.occasion,
          stampedAt: sql<Date>`coalesce(${claims.activatedAt}, ${claims.createdAt})`.mapWith(claims.createdAt),
          name: sql<string | null>`case when ${claims.namePublic} and ${claims.moderation} = 'approved' then ${claims.displayName} end`,
        })
        .from(claims)
        .where(eq(claims.status, "active"))
        .orderBy(desc(sql`coalesce(${claims.activatedAt}, ${claims.createdAt})`), desc(claims.registryNumber))
        .limit(limit);
      return rows.map((row) => ({ ...row, stampedAt: row.stampedAt.toISOString() }));
    },
  };
}
