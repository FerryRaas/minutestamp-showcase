import { describe, expect, it } from "vitest";

import { localMinute, registryToday, todayIn, utcToday, zoneLabel } from "@/lib/clock";

describe("utcToday", () => {
  it("takes the calendar date in UTC, whatever the offset of the instant", () => {
    expect(utcToday(new Date("2026-09-13T23:59:59Z"))).toBe("2026-09-13");
    expect(utcToday(new Date("2026-09-14T00:00:00Z"))).toBe("2026-09-14");
    expect(utcToday(new Date("2026-09-14T01:30:00+03:00"))).toBe("2026-09-13");
    expect(utcToday(new Date("2027-12-31T20:00:00-05:00"))).toBe("2028-01-01");
  });
});

// The present minute is the visitor's own, on the clock where they are.
describe("the present minute where the visitor is", () => {
  it("is their date and clock time, not UTC's", () => {
    expect(localMinute(new Date("2026-09-19T13:17:30Z"), "America/Toronto")).toEqual({ date: "2026-09-19", minuteIndex: 9 * 60 + 17 });
    expect(localMinute(new Date("2026-09-19T13:17:30Z"), "UTC")).toEqual({ date: "2026-09-19", minuteIndex: 13 * 60 + 17 });
  });

  it("can be a day behind UTC, or a day ahead", () => {
    expect(localMinute(new Date("2026-09-19T01:30:00Z"), "America/Toronto")).toEqual({ date: "2026-09-18", minuteIndex: 21 * 60 + 30 });
    expect(localMinute(new Date("2026-09-18T23:10:00Z"), "Asia/Tokyo")).toEqual({ date: "2026-09-19", minuteIndex: 8 * 60 + 10 });
  });

  it("keeps zones that are not whole hours from UTC, and midnight as 00:00", () => {
    expect(localMinute(new Date("2026-09-19T00:00:00Z"), "Asia/Kathmandu")).toEqual({ date: "2026-09-19", minuteIndex: 5 * 60 + 45 });
    expect(localMinute(new Date("2026-09-19T04:00:00Z"), "America/Toronto")).toEqual({ date: "2026-09-19", minuteIndex: 0 });
  });

  it("names the zone briefly, in English", () => {
    expect(zoneLabel(new Date("2026-09-19T13:17:30Z"), "America/Toronto")).toBe("EDT");
    expect(zoneLabel(new Date("2026-01-19T13:17:30Z"), "America/Toronto")).toBe("EST");
    expect(zoneLabel(new Date("2026-09-19T13:17:30Z"), "UTC")).toBe("UTC");
    expect(zoneLabel(new Date("2026-09-19T13:17:30Z"), "Asia/Riyadh")).toBe("GMT+3");
  });
});

describe("today in a named zone", () => {
  it("is that zone's date, or UTC's when the name is missing or unknown", () => {
    const evening = new Date("2026-09-19T01:30:00Z");
    expect(todayIn("America/Toronto", evening)).toBe("2026-09-18");
    expect(todayIn("Asia/Tokyo", evening)).toBe("2026-09-19");
    expect(todayIn(null, evening)).toBe("2026-09-19");
    expect(todayIn("Not/AZone", evening)).toBe("2026-09-19");
  });
});

// At the owner's decision: prices are reckoned from the date Anywhere on Earth
// (UTC−12), the last place a date ends, so no visitor's today is ever priced as past.
describe("the registry's today", () => {
  it("is the date in UTC−12, turning at 12:00 UTC", () => {
    expect(registryToday(new Date("2026-09-19T11:59:59Z"))).toBe("2026-09-18");
    expect(registryToday(new Date("2026-09-19T12:00:00Z"))).toBe("2026-09-19");
    expect(registryToday(new Date("2026-09-20T01:30:00Z"))).toBe("2026-09-19");
  });

  it("is never later than any visitor's own today, wherever they are", () => {
    const zones = ["Etc/GMT+12", "Pacific/Pago_Pago", "America/Los_Angeles", "America/Toronto", "UTC", "Asia/Kathmandu", "Asia/Tokyo", "Pacific/Kiritimati"];
    for (let hour = 0; hour < 48; hour += 1) {
      const now = new Date(Date.UTC(2026, 8, 19, hour, 7));
      for (const zone of zones) {
        expect(localMinute(now, zone).date >= registryToday(now), `${zone} at ${now.toISOString()}`).toBe(true);
      }
    }
  });
});
