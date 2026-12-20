import { describe, expect, it } from "vitest";

import { dateBandLabel, dayHeader, formatDollars, formatLongDate } from "@/lib/day/header";
import { price } from "@/lib/pricing/price";

// The entry page names the band of its date as the day header does.
describe("the date band label", () => {
  it("names a notable or marquee date, and nothing for a standard one", () => {
    expect(dateBandLabel("2027-02-14")).toBe("Marquee date");
    expect(dateBandLabel("2027-03-20")).toBe("Notable date");
    // The 13th is a standard date again.
    expect(dateBandLabel("2027-03-13")).toBeNull();
    expect(dateBandLabel("2027-03-14")).toBeNull();
  });
});

describe("formatting", () => {
  it("writes dates the long way, day first", () => {
    expect(formatLongDate("2027-03-14")).toBe("14 March 2027");
    expect(formatLongDate("1987-06-03")).toBe("3 June 1987");
    expect(formatLongDate("2026-09-30")).toBe("30 September 2026");
  });

  it("writes whole-dollar prices without cents", () => {
    expect(formatDollars(700)).toBe("$7");
    expect(formatDollars(12_000)).toBe("$120");
    expect(formatDollars(28_500)).toBe("$285");
    expect(formatDollars(1_950)).toBe("$19.50");
  });
});

describe("the day header for today and dates still to come", () => {
  it("counts the day's claims and quotes the next step", () => {
    expect(dayHeader({ date: "2027-03-14", today: "2026-09-13", claimedCount: 87 })).toEqual({
      title: "14 March 2027",
      tally: "87 of 1440 minutes claimed",
      dateBandLabel: null,
      priceLine: "$6 now, moves to $8 on 15 September 2026",
      claimed: { label: "Minutes claimed", value: "87", detail: "of 1440" },
      price: { label: "Standard minute", value: "$6", detail: "now" },
      nextStep: { label: "Next price step", value: "$8", detail: "on 15 September 2026" },
      hook: null,
    });
  });

  it("names the date band and applies its multiplier", () => {
    expect(dayHeader({ date: "2027-02-14", today: "2026-09-13", claimedCount: 25 })).toEqual({
      title: "14 February 2027",
      tally: "25 of 1440 minutes claimed",
      dateBandLabel: "Marquee date",
      priceLine: "$12 now, moves to $15 on 15 January 2027",
      claimed: { label: "Minutes claimed", value: "25", detail: "of 1440" },
      price: { label: "Standard minute", value: "$12", detail: "now" },
      nextStep: { label: "Next price step", value: "$15", detail: "on 15 January 2027" },
      hook: null,
    });
  });

  it("says 'after' the date when the next step is the Archive, as the pricing spec does", () => {
    // The September equinox, notable and, among the few that are.
    expect(dayHeader({ date: "2026-09-23", today: "2026-09-13", claimedCount: 12 })).toEqual({
      title: "23 September 2026",
      tally: "12 of 1440 minutes claimed",
      dateBandLabel: "Notable date",
      priceLine: "$13 now, moves to $15 after 23 September 2026",
      claimed: { label: "Minutes claimed", value: "12", detail: "of 1440" },
      price: { label: "Standard minute", value: "$13", detail: "now" },
      nextStep: { label: "Next price step", value: "$15", detail: "after 23 September 2026" },
      hook: null,
    });
  });

  it("treats today as still to come, not as the Archive", () => {
    expect(dayHeader({ date: "2026-09-14", today: "2026-09-14", claimedCount: 0 })).toEqual({
      title: "14 September 2026",
      tally: "0 of 1440 minutes claimed",
      dateBandLabel: null,
      priceLine: "$10 now, moves to $12 after 14 September 2026",
      claimed: { label: "Minutes claimed", value: "0", detail: "of 1440" },
      price: { label: "Standard minute", value: "$10", detail: "now" },
      nextStep: { label: "Next price step", value: "$12", detail: "after 14 September 2026" },
      hook: null,
    });
  });
});

describe("the day header for past dates", () => {
  it("offers entry #1 while no minute of the date is claimed", () => {
    expect(dayHeader({ date: "1987-06-03", today: "2026-09-13", claimedCount: 0 })).toEqual({
      title: "3 June 1987",
      tally: "entry #1 of 1440 for this date",
      dateBandLabel: null,
      priceLine: "$12 for a standard minute",
      claimed: null,
      price: { label: "Standard minute", value: "$12", detail: null },
      nextStep: null,
      hook: "entry #1 of 1440 for this date",
    });
  });

  it("drops the ordinal once the date has claims, and never shows a count", () => {
    const header = dayHeader({ date: "1987-06-03", today: "2026-09-13", claimedCount: 3 });
    expect(header).toEqual({
      title: "3 June 1987",
      tally: null,
      dateBandLabel: null,
      priceLine: "$12 for a standard minute",
      claimed: null,
      price: { label: "Standard minute", value: "$12", detail: null },
      nextStep: null,
      hook: null,
    });
    // Invariant 6 and M1: nothing of a past date's header gives its count away.
    expect(JSON.stringify(header)).not.toMatch(/\b3 of\b|#4|"3"/);
  });

  it("keeps the date multiplier and uses no glide language", () => {
    const header = dayHeader({ date: "1999-12-31", today: "2026-09-13", claimedCount: 0 });
    expect(header.dateBandLabel).toBe("Marquee date");
    expect(header.priceLine).toBe("$18 for a standard minute");
    expect(header.priceLine).not.toMatch(/moves|now/);
  });
});

describe("the quoted price", () => {
  it("is what price() charges a standard minute of that date", () => {
    const cases: [string, string][] = [
      ["2027-03-14", "2026-09-13"],
      ["2027-02-14", "2026-09-13"],
      ["2026-09-30", "2026-09-13"],
      ["1999-12-31", "2026-09-13"],
      ["2027-07-04", "2027-07-01"],
    ];
    for (const [date, today] of cases) {
      const standard = price(date, 581, today); // 09:41, a standard minute
      expect(dayHeader({ date, today, claimedCount: 0 }).priceLine.startsWith(formatDollars(standard.cents))).toBe(true);
    }
  });
});
