import { describe, expect, it } from "vitest";

import { commandsFor, type Command } from "@/lib/day/command";
import { claimableRange } from "@/lib/pricing/price";

// The command bar: what a query can mean, in the
// order the bar offers it. A number on its own stays the ordinal first, as it was in the
// search box it replaces, then a day of the month on show.

const range = claimableRange("2026-09-16");
const context = { shownDate: "2027-12-25", today: "2026-09-16", range };
const kinds = (commands: readonly Command[]) => commands.map((command) => command.kind);

describe("the command bar", () => {
  it("takes a time or an ordinal as a minute of the day on show", () => {
    expect(commandsFor("09:41", context)).toEqual([
      { kind: "minute", date: "2027-12-25", minuteIndex: 581, label: "2027-12-25 · 09:41 · #582", detail: "25 December 2027" },
    ]);
    expect(commandsFor("#582", context)[0]).toMatchObject({ kind: "minute", minuteIndex: 581 });
    expect(commandsFor("9.41", context)[0]).toMatchObject({ kind: "minute", minuteIndex: 581 });
  });

  it("offers a small number as the ordinal first, then as a day of the month on show", () => {
    const commands = commandsFor("25", context);
    expect(kinds(commands)).toEqual(["minute", "day"]);
    expect(commands[0]).toMatchObject({ minuteIndex: 24, label: "2027-12-25 · 00:24 · #25" });
    expect(commands[1]).toEqual({ kind: "day", date: "2027-12-25", label: "25 December 2027", detail: "Saturday" });
  });

  it("offers no day the month on show does not have", () => {
    expect(kinds(commandsFor("31", { ...context, shownDate: "2027-02-10" }))).toEqual(["minute"]);
  });

  it("takes a whole date, written out or in figures", () => {
    const day = { kind: "day", date: "2027-03-14", label: "14 March 2027", detail: "Sunday" };
    expect(commandsFor("2027-03-14", context)).toEqual([day]);
    expect(commandsFor("2027/03/14", context)).toEqual([day]);
    expect(commandsFor("14 March 2027", context)).toEqual([day]);
    expect(commandsFor("14 mar 2027", context)).toEqual([day]);
    expect(commandsFor("March 14, 2027", context)).toEqual([day]);
  });

  it("takes a date and a minute together", () => {
    expect(commandsFor("1987-06-03 14:20", context)).toEqual([
      { kind: "minute", date: "1987-06-03", minuteIndex: 860, label: "1987-06-03 · 14:20 · #861", detail: "3 June 1987" },
    ]);
    expect(commandsFor("2027-03-14 #1", context)[0]).toMatchObject({ kind: "minute", date: "2027-03-14", minuteIndex: 0 });
  });

  it("offers nothing outside the claimable range, or for a date that does not exist", () => {
    expect(commandsFor("1949-12-31", context)).toEqual([]);
    expect(commandsFor("2028-01-01", context)).toEqual([]);
    expect(commandsFor("2027-02-30", context)).toEqual([]);
    expect(commandsFor("2027-03-14 24:00", context)).toEqual([]);
  });

  it("finds an occasion by name, the closest match first, on its next date", () => {
    const commands = commandsFor("christmas", context);
    expect(commands[0]).toEqual({ kind: "occasion", date: "2026-12-25", occasionId: "christmas", label: "Christmas", detail: "25 December 2026" });
    expect(commands[1]).toMatchObject({ occasionId: "christmas-eve", date: "2026-12-24" });
  });

  it("finds a national day by its country, and names the country unless the name already does", () => {
    expect(commandsFor("canada", context)[0]).toEqual({
      kind: "occasion",
      date: "2027-07-01",
      occasionId: "national-ca-canada-day",
      label: "Canada Day",
      detail: "1 July 2027",
    });
    expect(commandsFor("mexico", context)[0]).toMatchObject({ date: "2026-09-16", label: "Independence Day · Mexico" });
  });

  it("keeps a long list of matches short", () => {
    expect(commandsFor("independence", context).length).toBeLessThanOrEqual(8);
    expect(commandsFor("independence", context).length).toBeGreaterThan(3);
  });

  it("offers today and the occasions coming up when nothing is typed yet", () => {
    const commands = commandsFor("  ", context);
    expect(commands[0]).toEqual({ kind: "day", date: "2026-09-16", label: "16 September 2026", detail: "Today" });
    expect(commands.slice(1).every((command) => command.kind === "occasion")).toBe(true);
    expect(commands.length).toBeGreaterThan(1);
  });

  it("offers nothing it cannot read", () => {
    expect(commandsFor("zzzz", context)).toEqual([]);
    expect(commandsFor("1441", context)).toEqual([]);
  });
});
