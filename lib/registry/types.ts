import type { CertificateLanguage } from "@/lib/certificate/languages";
import type { CalendarDate, DateBand, PriceQuote } from "@/lib/pricing/types";

// Response shapes of the read API in the data model spec. Counts are day-scoped;
// no year-level or catalogue-level counter exists in any of them (invariant 6).

export type CellStatus = "available" | "pending" | "claimed";

export type SpotlightTier = "silver" | "gold" | "diamond";

export type DayCell = {
  readonly minute_index: number;
  readonly status: CellStatus;
  /** Always null until Spotlight exists. */
  readonly tier: SpotlightTier | null;
};

/** GET /api/day/:date */
export type DayView = {
  readonly claimed_count: number;
  readonly date_band: DateBand;
  readonly cells: readonly DayCell[];
};

/** One element of GET /api/month/:yyyy-mm */
export type MonthDay = {
  readonly date: CalendarDate;
  readonly claimed_count: number;
  readonly date_band: DateBand;
};

export type MinuteEntry = {
  readonly registry_number: string;
  /** Null until moderation approves it (invariant 9). */
  readonly display_name: string | null;
  /** Null until moderation approves it (invariant 9). */
  readonly message: string | null;
  readonly is_first_on_date: boolean;
  readonly certificate_url: string | null;
  /** When the entry was recorded: the moment its payment landed. */
  readonly stamped_at: string;
  /** An occasion id from the occasions spec, or null for the classic certificate. */
  readonly occasion: string | null;
  readonly certificate_language: CertificateLanguage;
  /** The registrant chose not to show their name and message; the page says so. */
  readonly name_withheld: boolean;
  readonly tier: SpotlightTier | null;
};

/** GET /api/minute/:date/:index */
export type MinuteView =
  | {
      readonly date: CalendarDate;
      readonly minute_index: number;
      readonly status: "available" | "pending";
      readonly price: PriceQuote;
      readonly entry: null;
    }
  | {
      readonly date: CalendarDate;
      readonly minute_index: number;
      readonly status: "claimed";
      readonly price: null;
      readonly entry: MinuteEntry;
    };
