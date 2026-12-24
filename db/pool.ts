import { Pool } from "pg";

/** Long enough for Neon to wake a sleeping database; pg itself would wait for ever. */
const CONNECTION_TIMEOUT_MS = 10_000;
/** Short, because a server on Vercel is kept awake until its idle connections close (db/client.ts). */
const IDLE_TIMEOUT_MS = 5_000;

/**
 * A pg pool for a Neon connection string. Neon's URLs carry sslmode=require and
 * channel_binding=require: pg reads the first as verify-full with a warning and ignores
 * the second, so both are made explicit here.
 */
export function createPool(url: string): Pool {
  const connection = new URL(url);
  const channelBinding = connection.searchParams.get("channel_binding") === "require";
  connection.searchParams.delete("sslmode");
  connection.searchParams.delete("channel_binding");

  const pool = new Pool({
    connectionString: connection.toString(),
    ssl: { rejectUnauthorized: true },
    enableChannelBinding: channelBinding,
    connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
    idleTimeoutMillis: IDLE_TIMEOUT_MS,
  });
  // The pool has already discarded the connection. Unheard, the event would end the process;
  // only the message is logged, since the error carries the whole client and its address.
  pool.on("error", (error) => {
    console.warn(`An idle database connection dropped: ${error.message}`);
  });
  return pool;
}
