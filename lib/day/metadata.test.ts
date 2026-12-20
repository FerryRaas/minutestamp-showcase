import { describe, expect, it } from "vitest";

import { bannedWordsIn } from "@/lib/certificate/banned-words";
import { dayMetadata } from "@/lib/day/metadata";

// A day page's title and the words its link preview carries, as the day header says
// them: a count for today and later dates only, day-scoped, never a year's (invariant 6).

const today = "2026-09-19";

describe("a day page's title and description", () => {
  it("names the date, and the day's count for a date still ahead", () => {
    const copy = dayMetadata({ date: "2027-03-16", today, claimedCount: 87 });
    expect(copy.title).toBe("16 March 2027");
    expect(copy.path).toBe("/day/2027-03-16");
    expect(copy.description).toBe("87 of 1440 minutes claimed. Pick one still open and have it stamped.");
  });

  it("says every minute is open while none is claimed", () => {
    expect(dayMetadata({ date: today, today, claimedCount: 0 }).description).toBe(
      "All 1440 minutes still open. Pick one and have it stamped.",
    );
  });

  it("leads with the date's occasion", () => {
    expect(dayMetadata({ date: "2027-02-14", today, claimedCount: 3 }).description).toBe(
      "Valentine's Day. 3 of 1440 minutes claimed. Pick one still open and have it stamped.",
    );
  });

  it("gives a past date no count, as its header does, and the entry #1 hook while it holds", () => {
    expect(dayMetadata({ date: "1987-06-02", today, claimedCount: 0 }).description).toBe(
      "All 1440 minutes still open. The first claimed becomes entry #1 of 1440 for this date.",
    );
    const claimed = dayMetadata({ date: "1987-06-02", today, claimedCount: 12 }).description;
    expect(claimed).toBe("Each of its 1440 minutes can be claimed once. Pick one still open and have it stamped.");
    expect(claimed).not.toMatch(/12/);
  });

  it("stops offering a minute when none is left", () => {
    expect(dayMetadata({ date: "2027-03-16", today, claimedCount: 1440 }).description).toBe("1440 of 1440 minutes claimed.");
    expect(dayMetadata({ date: "1987-06-02", today, claimedCount: 1440 }).description).toBe("Every minute of this date is claimed.");
  });

  it("uses none of the words the product never uses", () => {
    for (const [date, claimedCount] of [["2027-02-14", 0], ["2027-02-14", 5], ["1987-06-02", 0], ["1987-06-02", 5]] as const) {
      const { title, description } = dayMetadata({ date, today, claimedCount });
      expect(bannedWordsIn("en", `${title}\n${description}`)).toEqual([]);
    }
  });
});
