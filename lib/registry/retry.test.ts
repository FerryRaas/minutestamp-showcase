import { waitUntil } from "@vercel/functions";
import { describe, expect, it, vi } from "vitest";

import { createFakeClaimsSource } from "@/lib/registry/fake-source";
import { isDroppedConnection, retryingReads } from "@/lib/registry/retry";

vi.mock("@vercel/functions", () => ({ waitUntil: vi.fn() }));

// Vercel freezes an idle server between requests, and a database connection caught half open
// is dead when it thaws. A read that met one is asked once more, on a fresh connection.

const failedQuery = (cause: Error) => new Error("Failed query: select 1", { cause });
const dropped = () => failedQuery(new Error("Connection terminated unexpectedly"));

describe("knowing a dropped connection", () => {
  it("knows each way the live site has seen one, under the query error that wraps it", () => {
    expect(isDroppedConnection(dropped())).toBe(true);
    expect(isDroppedConnection(failedQuery(Object.assign(new Error("socket disconnected"), { code: "ECONNRESET" })))).toBe(true);
    expect(isDroppedConnection(failedQuery(Object.assign(new Error("Authentication timed out"), { code: "08P01" })))).toBe(true);
    expect(isDroppedConnection(new Error("Connection terminated due to connection timeout"))).toBe(true);
  });

  it("leaves every other failure alone", () => {
    expect(isDroppedConnection(failedQuery(Object.assign(new Error("relation does not exist"), { code: "42P01" })))).toBe(false);
    expect(isDroppedConnection(failedQuery(Object.assign(new Error("bad message"), { code: "08P01" })))).toBe(false);
    // The pool is full: asking again would only lengthen the queue.
    expect(isDroppedConnection(new Error("timeout exceeded when trying to connect"))).toBe(false);
    expect(isDroppedConnection("Connection terminated unexpectedly")).toBe(false);
  });
});

describe("a source that retries its reads", () => {
  it("asks once more after a dropped connection, with the same arguments", async () => {
    const claimedCount = vi.fn<(date: string) => Promise<number>>().mockRejectedValueOnce(dropped()).mockResolvedValueOnce(7);
    const source = retryingReads({ ...createFakeClaimsSource(), claimedCount });
    expect(await source.claimedCount("2027-03-14")).toBe(7);
    expect(claimedCount.mock.calls).toEqual([["2027-03-14"], ["2027-03-14"]]);
  });

  it("gives up after the second, and never retries another failure", async () => {
    const twice = vi.fn(async () => Promise.reject(dropped()));
    await expect(retryingReads({ ...createFakeClaimsSource(), claimedCount: twice }).claimedCount("2027-03-14")).rejects.toThrow("Failed query");
    expect(twice).toHaveBeenCalledTimes(2);

    const broken = vi.fn(async () => Promise.reject(new Error("syntax error")));
    await expect(retryingReads({ ...createFakeClaimsSource(), claimedCount: broken }).claimedCount("2027-03-14")).rejects.toThrow("syntax error");
    expect(broken).toHaveBeenCalledTimes(1);
  });

  it("keeps the server awake until the read is over, whether it succeeds or fails", async () => {
    const kept = vi.mocked(waitUntil);
    kept.mockClear();
    const broken = vi.fn(async () => Promise.reject(new Error("syntax error")));
    const source = retryingReads({ ...createFakeClaimsSource(), claimedCount: broken });
    await expect(source.claimedCount("2027-03-14")).rejects.toThrow("syntax error");
    expect(kept).toHaveBeenCalledTimes(1);
    await expect(kept.mock.calls[0]?.[0]).resolves.toBeUndefined();
  });
});
