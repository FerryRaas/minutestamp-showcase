import { Pool } from "pg";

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

  return new Pool({
    connectionString: connection.toString(),
    ssl: { rejectUnauthorized: true },
    enableChannelBinding: channelBinding,
  });
}
