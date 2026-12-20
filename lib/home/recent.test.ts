import { describe, expect, it } from "vitest";

import { stampedOn, timeAgo } from "@/lib/home/recent";

const at = (iso: string) => Date.parse(iso);

// `/`, Recently entered: how long ago, never a count (settled).
describe("how long ago an entry was stamped", () => {
  const stamp = "2026-09-18T21:07:30.000Z";

  it("counts minutes, then hours, then days", () => {
    expect(timeAgo(stamp, at("2026-09-18T21:07:59Z"))).toBe("Just now");
    expect(timeAgo(stamp, at("2026-09-18T21:08:30Z"))).toBe("1 minute ago");
    expect(timeAgo(stamp, at("2026-09-18T21:52:00Z"))).toBe("44 minutes ago");
    expect(timeAgo(stamp, at("2026-09-18T22:07:30Z"))).toBe("1 hour ago");
    expect(timeAgo(stamp, at("2026-09-19T20:00:00Z"))).toBe("22 hours ago");
    expect(timeAgo(stamp, at("2026-09-19T21:07:30Z"))).toBe("Yesterday");
    expect(timeAgo(stamp, at("2026-09-25T21:07:30Z"))).toBe("7 days ago");
  });

  it("gives the date after a month, and never a time still to come", () => {
    expect(timeAgo(stamp, at("2026-11-01T00:00:00Z"))).toBe("On 18 September 2026");
    expect(timeAgo(stamp, at("2026-09-18T21:00:00Z"))).toBe("Just now");
  });

  it("states the stamp in full, in UTC and 24-hour time, before the page knows the time", () => {
    expect(stampedOn(stamp)).toBe("18 September 2026, 21:07 UTC");
  });
});
