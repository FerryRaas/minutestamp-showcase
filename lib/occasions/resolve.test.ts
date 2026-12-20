import { describe, expect, it } from "vitest";

import { defaultOccasionsConfig } from "@/lib/occasions/catalogue";
import { chooserOccasions, countriesWithNationalDays, defaultOccasionOn, nextOccurrence, occasionById, occasionsOn, occasionTitle } from "@/lib/occasions/resolve";
import { claimableRange } from "@/lib/pricing/price";

// How an occasion reaches a certificate.

const idsOn = (date: string) => occasionsOn(date).map((occasion) => occasion.id);

describe("occasions on a date", () => {
  it("find the fixed occasion of the day", () => {
    expect(idsOn("2027-02-14")).toContain("valentines-day");
    expect(idsOn("2027-02-15")).not.toContain("valentines-day");
  });

  it("find every national day on a shared date, in the order the catalogue lists them", () => {
    expect(idsOn("2027-07-01")).toEqual([
      "national-bi-independence-day",
      "national-ca-canada-day",
      "national-rw-independence-day",
      "national-so-independence-day",
    ]);
  });

  it("put the defaults first", () => {
    expect(idsOn("1959-03-21")).toEqual(["nowruz", "march-equinox", "mothers-day-arab-world"]);
  });

  it("find computed occasions on the date their rule gives", () => {
    expect(idsOn("2027-03-28")).toContain("easter");
    expect(idsOn("2027-05-02")).toContain("orthodox-easter");
    expect(idsOn("2027-03-20")).toEqual(["march-equinox", "national-tn-independence-day"]);
  });

  it("never apply an occasion before its first occurrence", () => {
    expect(idsOn("2011-07-09")).toContain("national-ss-independence-day");
    expect(idsOn("2010-07-09")).not.toContain("national-ss-independence-day");
    expect(idsOn("1970-04-22")).toContain("earth-day");
    expect(idsOn("1969-04-22")).not.toContain("earth-day");
    expect(idsOn("1950-03-21")).toEqual(["nowruz", "march-equinox"]);
  });

  it("skip the years an occasion was not held", () => {
    expect(idsOn("2026-09-19")).toContain("oktoberfest-opening");
    expect(idsOn("2020-09-19")).not.toContain("oktoberfest-opening");
  });

  it("find Leap Day only in leap years", () => {
    expect(idsOn("2024-02-29")).toContain("leap-day");
    expect(idsOn("2027-02-28")).not.toContain("leap-day");
  });
});

describe("the default occasion", () => {
  it("is the global occasion of the date", () => {
    expect(defaultOccasionOn("2027-02-14")?.id).toBe("valentines-day");
    expect(defaultOccasionOn("2027-12-22")?.id).toBe("december-solstice");
    expect(defaultOccasionOn("2008-12-22")).toBeNull();
  });

  it("prefers a fixed default to a computed one on the same date", () => {
    expect(defaultOccasionOn("1950-03-21")?.id).toBe("nowruz");
  });

  it("is never a national day", () => {
    expect(defaultOccasionOn("2027-07-01")).toBeNull();
    expect(defaultOccasionOn("2027-07-04")).toBeNull();
  });

  it("is none when the date has no global occasion", () => {
    expect(defaultOccasionOn("2027-03-15")).toBeNull();
  });

  it("skips an occasion that is not offered yet, which has no design", () => {
    expect(defaultOccasionOn("2027-02-14", defaultOccasionsConfig, (id) => id !== "valentines-day")).toBeNull();
    expect(defaultOccasionOn("1950-03-21", defaultOccasionsConfig, (id) => id !== "nowruz")?.id).toBe("march-equinox");
  });
});

describe("the chooser", () => {
  // Since 2026-10-02, at the owner's word: personal occasions first.
  it("lists personal occasions, then the date's, then buyer-dated ones", () => {
    const ids = chooserOccasions("2027-02-14").map((occasion) => occasion.id);
    const kinds = chooserOccasions("2027-02-14").map((occasion) => occasion.kind);

    expect(ids[0]).toBe("birth");
    expect(ids.indexOf("valentines-day")).toBeGreaterThan(ids.indexOf("birth"));
    expect(ids.indexOf("ramadan")).toBeGreaterThan(ids.indexOf("valentines-day"));
    expect(kinds.lastIndexOf("personal")).toBeLessThan(kinds.indexOf("dated"));
    expect(kinds.lastIndexOf("dated")).toBeLessThan(kinds.indexOf("buyer-dated"));
    // The date's default stays its default, wherever the list puts it.
    expect(defaultOccasionOn("2027-02-14")?.id).toBe("valentines-day");
  });

  it("offers buyer-dated occasions on any date", () => {
    const ids = chooserOccasions("2027-08-03").map((occasion) => occasion.id);
    expect(ids).toContain("eid-al-fitr");
    expect(ids).toContain("hanukkah");
  });

  it("leaves out what is not offered", () => {
    const ids = chooserOccasions("2027-02-14", defaultOccasionsConfig, (id) => id !== "ramadan").map((occasion) => occasion.id);
    expect(ids).not.toContain("ramadan");
    expect(ids).toContain("eid-al-fitr");
  });
});

// Settled.3 for the command bar, shared with the home page.
describe("an occasion's title", () => {
  const title = (id: string) => {
    const occasion = occasionById(id);
    return occasion === null ? null : occasionTitle(occasion);
  };

  it("names the country of a national day unless its name already does", () => {
    expect(title("national-mx-independence-day")).toBe("Independence Day · Mexico");
    expect(title("national-ca-canada-day")).toBe("Canada Day");
  });

  it("is the name alone for any other occasion", () => {
    expect(title("wedding")).toBe("A wedding");
    expect(title("christmas")).toBe("Christmas");
  });
});

// The home page counts them rather than rounding a figure by hand.
describe("the countries with national days", () => {
  it("are counted once each, however many days a country has", () => {
    const countries = new Set(defaultOccasionsConfig.dated.flatMap((occasion) => (occasion.country === null ? [] : [occasion.country])));
    expect(countriesWithNationalDays()).toBe(countries.size);
    expect(countriesWithNationalDays()).toBeGreaterThan(150);
  });
});

describe("occasions by id", () => {
  it("finds every kind", () => {
    expect(occasionById("valentines-day")?.kind).toBe("dated");
    expect(occasionById("ramadan")?.kind).toBe("buyer-dated");
    expect(occasionById("wedding")?.kind).toBe("personal");
    expect(occasionById("no-such-occasion")).toBeNull();
  });
});

describe("an occasion's next date", () => {
  const byId = (id: string) => {
    const occasion = occasionById(id);
    if (occasion === null || occasion.kind !== "dated") throw new Error(`${id} is not a dated occasion`);
    return occasion;
  };

  it("is its next occurrence on or after the day asked from", () => {
    expect(nextOccurrence(byId("christmas"), "2026-09-16")).toBe("2026-12-25");
    expect(nextOccurrence(byId("christmas"), "2026-12-25")).toBe("2026-12-25");
    expect(nextOccurrence(byId("national-ca-canada-day"), "2026-09-16")).toBe("2027-07-01");
  });

  it("is its latest occurrence when none is left in the claimable range", () => {
    // In 2026 the range ends on 2027-12-31, so 2028-02-29 is not open and the leap day
    // before it is the one to open.
    const open2026 = claimableRange("2026-09-16");
    expect(nextOccurrence(byId("leap-day"), "2026-09-16", undefined, open2026)).toBe("2024-02-29");
    expect(nextOccurrence(byId("christmas"), "2027-12-26", undefined, open2026)).toBe("2027-12-25");
  });

  // Another year opens each 1 January, and an occasion's next date moves into it.
  it("reaches into the year that opened this January", () => {
    expect(nextOccurrence(byId("leap-day"), "2027-01-01", undefined, claimableRange("2027-01-01"))).toBe("2028-02-29");
  });

  it("never falls before the occasion's first year, nor in a year it was not held", () => {
    expect(nextOccurrence(byId("earth-day"), "1955-01-01")).toBe("1970-04-22");
    expect(nextOccurrence(byId("oktoberfest-opening"), "2020-01-01")).toBe("2022-09-17");
  });
});
