import { describe, expect, it } from "vitest";

import { archiveRedirect, FINDER_MESSAGES, finderDateMessage, finderMinute, parseFinderChoice, parseFinderTime } from "@/lib/home/finder";

const TODAY = "2026-09-18";

// `/`: the time is typed, 24-hour, with any separator or none.
describe("a typed time", () => {
  it("reads a clock time with or without a separator", () => {
    expect(parseFinderTime("14:20")).toBe(860);
    expect(parseFinderTime("14.20")).toBe(860);
    expect(parseFinderTime("14,20")).toBe(860);
    expect(parseFinderTime("1420")).toBe(860);
    expect(parseFinderTime(" 9:41 ")).toBe(581);
    expect(parseFinderTime("941")).toBe(581);
    expect(parseFinderTime("00:00")).toBe(0);
    expect(parseFinderTime("23:59")).toBe(1439);
  });

  it("refuses what is not a time of day", () => {
    for (const text of ["", "24:00", "12:60", "9", "12:5", "9:41 AM", "noon", "12:34:56"]) {
      expect(parseFinderTime(text)).toBeNull();
    }
  });

  it("takes the hour alone when the exact minute is not known, as the hour mark", () => {
    expect(parseFinderTime("14", true)).toBe(840);
    expect(parseFinderTime("7", true)).toBe(420);
    expect(parseFinderTime("14:00", true)).toBe(840);
    expect(parseFinderTime("24", true)).toBeNull();
    expect(parseFinderTime("14:20", true)).toBeNull();
  });
});

describe("a choice in the finder", () => {
  it("is a claimable date and a minute of it", () => {
    expect(parseFinderChoice({ date: "1987-06-03", time: "14:20", hourOnly: false }, TODAY)).toEqual({ ok: true, date: "1987-06-03", minuteIndex: 860 });
  });

  it("names the field to fix, in words", () => {
    expect(parseFinderChoice({ date: "", time: "14:20", hourOnly: false }, TODAY)).toEqual({ ok: false, field: "date", message: finderDateMessage(TODAY) });
    expect(parseFinderChoice({ date: "1949-12-31", time: "14:20", hourOnly: false }, TODAY)).toMatchObject({ ok: false, field: "date" });
    expect(parseFinderChoice({ date: "2028-01-01", time: "14:20", hourOnly: false }, TODAY)).toMatchObject({ ok: false, field: "date" });
    expect(parseFinderChoice({ date: "1987-06-03", time: "25:00", hourOnly: false }, TODAY)).toEqual({ ok: false, field: "time", message: FINDER_MESSAGES.time });
    expect(parseFinderChoice({ date: "1987-06-03", time: "", hourOnly: true }, TODAY)).toEqual({ ok: false, field: "time", message: FINDER_MESSAGES.hour });
  });

  it("says the range in full, as it stands today", () => {
    expect(finderDateMessage(TODAY)).toBe("Enter a date between 1 January 1950 and 31 December 2027.");
    expect(finderDateMessage("2027-01-01")).toBe("Enter a date between 1 January 1950 and 31 December 2028.");
  });
});

// Settled: the Archive page went into the finder; its address only redirects.
describe("the Archive's old address", () => {
  const redirect = (query: string) => archiveRedirect(new URLSearchParams(query), TODAY);

  it("sends a date and a time to the minute's entry page", () => {
    expect(redirect("date=1987-06-03&time=09:41")).toBe("/minute/1987-06-03/09:41");
    expect(redirect("date=2027-03-14&time=1420")).toBe("/minute/2027-03-14/14:20");
    expect(redirect("date=1987-06-03&time=14&unknown=on")).toBe("/minute/1987-06-03/14:00");
  });

  it("sends a date alone to its grid, and anything else home", () => {
    expect(redirect("date=2027-03-14")).toBe("/day/2027-03-14");
    expect(redirect("date=2027-03-14&time=nonsense")).toBe("/day/2027-03-14");
    expect(redirect("")).toBe("/");
    expect(redirect("date=2030-01-01&time=09:41")).toBe("/");
    expect(redirect("date=yesterday")).toBe("/");
  });
});

describe("the finder's popover", () => {
  it("prices an available minute with its reason, and opens its day at the minute", () => {
    expect(finderMinute({ date: "2027-02-14", minuteIndex: 671, status: "available", claimedCount: 12, today: TODAY })).toEqual({
      notation: "2027-02-14 · 11:11 · #672",
      status: "available",
      statusLabel: "Available",
      price: { amount: "$12", reason: "Marquee date ×1.5, 180 to 31 days away" },
      hook: null,
      entryHref: null,
      dayHref: "/day/2027-02-14#11:11",
    });
  });

  it("gives a past date one number and the entry #1 hook while nothing of that date is claimed", () => {
    const copy = finderMinute({ date: "1987-06-03", minuteIndex: 860, status: "available", claimedCount: 0, today: TODAY });
    expect(copy.price).toEqual({ amount: "$12", reason: "Once the date has passed" });
    expect(copy.hook).toBe("You would hold entry #1 of 1440 for 3 June 1987.");
  });

  it("leads a claimed minute to its entry, and prices neither a claimed nor a pending one", () => {
    expect(finderMinute({ date: "2027-03-14", minuteIndex: 581, status: "claimed", claimedCount: 3, today: TODAY })).toMatchObject({
      statusLabel: "Claimed",
      price: null,
      hook: null,
      entryHref: "/minute/2027-03-14/09:41",
    });
    expect(finderMinute({ date: "2027-03-14", minuteIndex: 581, status: "pending", claimedCount: 3, today: TODAY })).toMatchObject({
      statusLabel: "Being claimed",
      price: null,
      entryHref: null,
    });
  });
});
