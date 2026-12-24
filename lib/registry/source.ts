import type { CertificateLanguage } from "@/lib/certificate/languages";
import { devSurfacesAllowed, type DevEnv } from "@/lib/dev";
import type { CalendarDate } from "@/lib/pricing/types";

/** The claim statuses that hold a minute under the partial unique index (invariant 1). */
export type HeldStatus = "pending" | "active";

export type HeldMinute = {
  readonly minuteIndex: number;
  readonly status: HeldStatus;
};

/** One minute of one date. */
export type MinuteOfDate = {
  readonly date: CalendarDate;
  readonly minuteIndex: number;
};

export type ClaimRecord = {
  readonly status: HeldStatus;
  readonly registryNumber: string;
  readonly displayName: string;
  readonly message: string | null;
  readonly moderation: string;
  readonly isFirstOnDate: boolean;
  readonly certificateUrl: string | null;
  /** When the entry was recorded: the moment its payment landed. ISO 8601, UTC. */
  readonly stampedAt: string;
  /** An occasion id from the occasions spec, or null for the classic certificate. */
  readonly occasion: string | null;
  readonly certificateLanguage: CertificateLanguage;
  /** Whether the registrant chose to show their name in public. */
  readonly namePublic: boolean;
  /** Whether they chose to show the message with it; never true without the name. */
  readonly messagePublic: boolean;
};

/**
 * What of a claim's name and message may be shown in public: only what moderation
 * approved (invariant 9) and its registrant chose to show. `withheld` says the registrant
 * chose not to, which the site may say; a name still in moderation is simply not shown.
 */
export function publicName(claim: ClaimRecord): { name: string | null; message: string | null; withheld: boolean } {
  if (!claim.namePublic) return { name: null, message: null, withheld: true };
  const approved = claim.moderation === "approved";
  return {
    name: approved ? claim.displayName : null,
    // The message is its own choice, and waits for the same review as the name.
    message: approved && claim.messagePublic ? claim.message : null,
    withheld: false,
  };
}

/** An active entry and where it sits, as found from its registry number. */
export type HeldEntry = {
  readonly date: CalendarDate;
  readonly minuteIndex: number;
  readonly claim: ClaimRecord;
};

/**
 * An entry as the home page's Recently entered lists it: where it sits, its
 * occasion and when it was stamped. Never a name, and never a count.
 */
export type RecentEntry = {
  readonly date: CalendarDate;
  readonly minuteIndex: number;
  readonly occasion: string | null;
  /** When the entry was recorded. ISO 8601, UTC. */
  readonly stampedAt: string;
  /**
   * The name, only where its registrant chose to show it and a person has approved it
   * (invariant 9); null otherwise, and then the strip shows the minute alone.
   */
  readonly name: string | null;
};

/** Where the read layer gets claims from: the database, or dev-only fake claims. */
export interface ClaimsSource {
  /** The active entry with this registry number. Pending and released claims have none. */
  entryByRegistryNumber(registryNumber: string): Promise<HeldEntry | null>;
  heldMinutes(date: CalendarDate): Promise<readonly HeldMinute[]>;
  /** The materialized day count. A date nobody has claimed counts zero. */
  claimedCount(date: CalendarDate): Promise<number>;
  /** Day counts within an inclusive date range. Dates with no claims may be absent. */
  claimedCounts(from: CalendarDate, to: CalendarDate): Promise<ReadonlyMap<CalendarDate, number>>;
  heldClaim(date: CalendarDate, minuteIndex: number): Promise<ClaimRecord | null>;
  /** Which of these minutes are held. One read, however many are asked about. */
  heldAmong(minutes: readonly MinuteOfDate[]): Promise<readonly MinuteOfDate[]>;
  /** The latest active entries, newest first. Pending and released claims are never listed. */
  recentEntries(limit: number): Promise<readonly RecentEntry[]>;
}

export type ClaimsSourceKind = "database" | "fake";

/**
 * Fake claims only when `DEV_FAKE_CLAIMS=on`, and only where development surfaces are
 * allowed: development, test, or a Vercel Preview, where link previews are tested.
 * A production deployment always reads the database, even if the switch is left on by
 * mistake.
 */
export function claimsSourceKind(env: DevEnv & { readonly DEV_FAKE_CLAIMS?: string }): ClaimsSourceKind {
  return devSurfacesAllowed(env) && env.DEV_FAKE_CLAIMS === "on" ? "fake" : "database";
}
