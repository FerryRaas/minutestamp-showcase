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
    holder.minutestampDatabase = drizzle(createPool(url));
  }
  return holder.minutestampDatabase;
}
