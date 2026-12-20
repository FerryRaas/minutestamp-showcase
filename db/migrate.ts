import { fileURLToPath } from "node:url";

import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";

import { createPool } from "@/db/pool";
import { dayStats } from "@/db/schema";
import { seedMinutes } from "@/db/seed";

// Applies pending migrations, then re-syncs the 1440 minutes from the pricing config.
// Run with `npm run db:migrate`. Never prints the connection string.

const MIGRATIONS = fileURLToPath(new URL("./migrations", import.meta.url));

async function main(): Promise<void> {
  const url = process.env.DATABASE_URL_UNPOOLED;
  if (!url) {
    throw new Error("DATABASE_URL_UNPOOLED is not set. Add it to .env.local.");
  }

  const pool = createPool(url);
  try {
    const db = drizzle(pool);
    await migrate(db, { migrationsFolder: MIGRATIONS });
    const minuteCount = await seedMinutes(db);
    const [days] = await db.select({ count: sql<number>`count(*)::int` }).from(dayStats);
    console.log(`migrations applied; minutes: ${minuteCount} rows; day_stats: ${days?.count ?? 0} rows`);
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "migration failed");
  process.exitCode = 1;
});
