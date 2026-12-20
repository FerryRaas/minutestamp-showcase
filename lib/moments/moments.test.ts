import { describe, expect, it } from "vitest";

import { bannedWordsIn } from "@/lib/certificate/banned-words";
import { HOME_MOMENTS, MOMENTS, MOMENT_GROUPS, homeMoments, momentAt, momentMinute, momentsOfGroup, momentsOfKind } from "@/lib/moments/moments";
import { isClaimableDate } from "@/lib/pricing/price";

// From the owner's review before opening: minutes worth exploring, so that a visitor
// to an empty registry has somewhere to go, and sees the idea at once. The owner approved
// the list; every minute in it is either documented to the minute or true by the calendar.

const TODAY = "2026-09-25";

describe("the list", () => {
  it("is the thirteen the owner approved and the twenty-three added on 2026-10-04, in five groups", () => {
    expect(MOMENTS).toHaveLength(36);
    expect(momentsOfKind("history").length + momentsOfKind("calendar").length).toBe(MOMENTS.length);
    for (const group of MOMENT_GROUPS) expect(momentsOfGroup(group).length, group).toBeGreaterThan(0);
    expect(MOMENTS.every((moment) => MOMENT_GROUPS.includes(moment.group))).toBe(true);
    // A calendar moment is in the calendar group, and only one is.
    expect(momentsOfGroup("calendar").every((moment) => moment.kind === "calendar")).toBe(true);
    expect(momentsOfKind("calendar").every((moment) => moment.group === "calendar")).toBe(true);
  });

  it("lists a group's moments oldest first", () => {
    const dates = momentsOfGroup("space").map((moment) => moment.date);
    expect(dates).toEqual([...dates].sort());
  });

  it("brings the Arab and regional moments in beside the rest", () => {
    const ids = MOMENTS.map((moment) => moment.id);
    for (const id of ["arab-astronaut", "hope-launch", "hope-mars", "emirati-iss", "saudi-argentina", "morocco-portugal"]) expect(ids).toContain(id);
  });

  it("gives the home page six free moments, the next taking the place of one claimed", () => {
    expect(homeMoments().map((moment) => moment.id)).toEqual([...HOME_MOMENTS]);
    const free = MOMENTS.filter((moment) => moment.id !== "everest");
    const six = homeMoments(free).map((moment) => moment.id);
    expect(six).toHaveLength(6);
    expect(six).not.toContain("everest");
    expect(six.slice(0, 5)).toEqual(HOME_MOMENTS.filter((id) => id !== "everest"));
    expect(homeMoments([])).toEqual([]);
  });

  it("names every moment once, and gives every minute to one moment", () => {
    expect(new Set(MOMENTS.map((moment) => moment.id)).size).toBe(MOMENTS.length);
    expect(new Set(MOMENTS.map((moment) => `${moment.date} ${moment.clock}`)).size).toBe(MOMENTS.length);
  });

  it("holds only minutes that can be claimed", () => {
    for (const moment of MOMENTS) {
      expect(isClaimableDate(moment.date, TODAY), moment.id).toBe(true);
      expect(momentMinute(moment), moment.id).toBeGreaterThanOrEqual(0);
      expect(momentMinute(moment), moment.id).toBeLessThan(1440);
    }
  });

  // A minute of the registry is the clock where it happened. A moment in
  // history says whose clock that is, and where the minute was checked; one the calendar
  // made is the same minute on every clock, and needs neither.
  it("says whose clock a moment in history is on, and where it was checked", () => {
    for (const moment of momentsOfKind("history")) {
      expect(moment.clockNote, moment.id).not.toBeNull();
      expect(moment.source, moment.id).toMatch(/^https:\/\//);
    }
    for (const moment of momentsOfKind("calendar")) {
      expect(moment.clockNote, moment.id).toBeNull();
      expect(moment.source, moment.id).toBeNull();
    }
  });

  it("puts the Moon in UTC, since it keeps no clock (the owner's choice)", () => {
    const moon = MOMENTS.filter((moment) => moment.id === "moon-landing" || moment.id === "first-step");
    expect(moon.map((moment) => [moment.date, moment.clock])).toEqual([
      ["1969-07-20", "20:17"],
      ["1969-07-21", "02:56"],
    ]);
    for (const moment of moon) expect(moment.clockNote).toBe("In UTC, since the Moon keeps no clock");
  });

  it("uses none of the words the product never uses", () => {
    const words = MOMENTS.flatMap((moment) => [moment.title, moment.line, moment.clockNote ?? ""]).join("\n");
    expect(bannedWordsIn("en", words)).toEqual([]);
  });
});

describe("finding a moment", () => {
  it("knows a minute by its date and its index", () => {
    expect(momentAt("1953-05-29", 11 * 60 + 30)?.id).toBe("everest");
    expect(momentAt("1953-05-29", 11 * 60 + 31)).toBeNull();
    expect(momentAt("2000-01-01", 0)?.id).toBe("year-2000");
  });
});

describe("the home page's six", () => {
  it("are six the list holds, both kinds among them", () => {
    expect(HOME_MOMENTS).toHaveLength(6);
    const six = homeMoments();
    expect(six.map((moment) => moment.id)).toEqual([...HOME_MOMENTS]);
    expect(new Set(six.map((moment) => moment.kind))).toEqual(new Set(["history", "calendar"]));
  });
});
