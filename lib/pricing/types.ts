/** A calendar date in `YYYY-MM-DD`, always UTC, never a timestamp. */
export type CalendarDate = string;

/** A span of dates, both ends included. */
export type DateRange = { readonly start: CalendarDate; readonly end: CalendarDate };

/** Where a date sits on the proximity glide, from the pricing spec. */
export type ProximityBand = "catalogue" | "approaching" | "imminent" | "archive";

/** How desirable the minute within the day is. */
export type MinuteBand = "standard" | "hour_mark" | "pattern" | "signature";

/** Calendar prestige of the date. Fixed for a date, in every year, forever. */
export type DateBand = "standard" | "notable" | "marquee";

/** The next dated increase for this exact minute, or null if none can happen. */
export type PriceStep = {
  readonly cents: number;
  readonly band: ProximityBand;
  /** First day, UTC, on which `cents` is what the minute costs. */
  readonly effective_from: CalendarDate;
};

export type PriceQuote = {
  readonly cents: number;
  readonly band: ProximityBand;
  readonly reason: {
    readonly minute_band: MinuteBand;
    readonly date_band: DateBand;
    /** True when the proximity floor, not the minute base, set the price. */
    readonly floor_applied: boolean;
  };
  readonly next_step: PriceStep | null;
};
