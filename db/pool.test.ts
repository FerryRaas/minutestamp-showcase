import { afterEach, describe, expect, it, vi } from "vitest";

import { createPool } from "@/db/pool";

const URL = "postgres://someone:secret@db.example.test/registry?sslmode=require&channel_binding=require";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the database pool", () => {
  it("gives up on a connection that does not open, and lets idle ones go", async () => {
    const pool = createPool(URL);
    expect(pool.options.connectionTimeoutMillis).toBe(10_000);
    expect(pool.options.idleTimeoutMillis).toBe(5_000);
    await pool.end();
  });

  // Without a listener, Node ends the process when an idle connection drops.
  it("survives an idle connection dropping, and logs why without the connection's details", async () => {
    const log = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const pool = createPool(URL);
    expect(() => pool.emit("error", new Error("Connection terminated unexpectedly"), {} as never)).not.toThrow();
    expect(log.mock.calls).toEqual([["An idle database connection dropped: Connection terminated unexpectedly"]]);
    await pool.end();
  });
});
