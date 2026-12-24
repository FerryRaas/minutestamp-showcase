import { attachDatabasePool } from "@vercel/functions";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";

import { createPool } from "@/db/pool";

// One pool per server process, on the pooled Neon URL. Development hot reload
// re-evaluates modules, so the instance is kept on globalThis rather than recreated.
const holder = globalThis as typeof globalThis & { minutestampDatabase?: NodePgDatabase };

export function database(): NodePgDatabase {
  if (holder.minutestampDatabase === undefined) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error("DATABASE_URL is not set. Add it to .env.local.");
    }
    const pool = createPool(url);
    // Vercel freezes an idle server, and its open connections die with it. This keeps the
    // server awake until they have closed on their own; anywhere else it does nothing.
    attachDatabasePool(pool);
    holder.minutestampDatabase = drizzle(pool);
  }
  return holder.minutestampDatabase;
}
