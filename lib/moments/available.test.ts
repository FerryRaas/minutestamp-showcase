import { beforeEach, describe, expect, it, vi } from "vitest";

import { availableMoments } from "@/lib/moments/available";
import { MOMENTS, momentMinute } from "@/lib/moments/moments";
import { getHeldAmong } from "@/lib/registry/cached";

vi.mock("@/lib/registry/cached", () => ({ getHeldAmong: vi.fn() }));
const held = vi.mocked(getHeldAmong);

beforeEach(() => {
  held.mockReset();
});

describe("the moments still free", () => {
  it("are found in one read, however many moments there are", async () => {
    held.mockResolvedValue([]);
    expect(await availableMoments()).toEqual(MOMENTS);
    expect(held).toHaveBeenCalledTimes(1);
    expect(held.mock.calls[0]?.[0]).toHaveLength(MOMENTS.length);
  });

  it("leave out one that is held, and only that one", async () => {
    const taken = MOMENTS[3]!;
    held.mockResolvedValue([{ date: taken.date, minuteIndex: momentMinute(taken) }]);
    expect(await availableMoments()).toEqual(MOMENTS.filter((moment) => moment !== taken));
  });

  it("keep a moment whose date is held at another minute", async () => {
    const moment = MOMENTS[0]!;
    held.mockResolvedValue([{ date: moment.date, minuteIndex: momentMinute(moment) + 1 }]);
    expect(await availableMoments([moment])).toEqual([moment]);
  });
});
