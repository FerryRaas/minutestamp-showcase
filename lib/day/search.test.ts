import { describe, expect, it } from "vitest";

import { parseMinuteQuery } from "@/lib/day/search";

// As settled after M1.6: a number on its own is the ordinal, 1 to
// 1440, with or without a leading #. A time needs a separator: 09:41, 9.41 or 9,41.
describe("the minute search", () => {
  it.each([
    ["582", 581],
    ["#582", 581],
    ["941", 940],
    ["1", 0],
    ["#1", 0],
    ["1440", 1439],
    ["1230", 1229],
    ["0582", 581],
    [" 720 ", 719],
    [" #720 ", 719],
  ])("reads %j as an ordinal", (query, minuteIndex) => {
    expect(parseMinuteQuery(query)).toBe(minuteIndex);
  });

  it.each([
    ["09:41", 581],
    ["9:41", 581],
    ["9.41", 581],
    ["09.41", 581],
    ["9,41", 581],
    ["00:00", 0],
    ["12:30", 750],
    [" 23:59 ", 1439],
  ])("reads %j as a time", (query, minuteIndex) => {
    expect(parseMinuteQuery(query)).toBe(minuteIndex);
  });

  it.each([
    "", "   ", "abc", "0", "#0", "1441", "#1441", "2359", "12345", "#58a", "# 582",
    "24:00", "9:60", "9:4", "9:41am", "-9:41", "-582", "5.5.5",
  ])("finds nothing for %j", (query) => {
    expect(parseMinuteQuery(query)).toBeNull();
  });
});
