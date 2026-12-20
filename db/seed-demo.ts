import { drizzle } from "drizzle-orm/node-postgres";

import { createPool } from "@/db/pool";
import { clearDemoClaims, seedDemoClaims } from "@/db/seed-claims";
import { registryToday } from "@/lib/clock";

// Writes, or removes, the seeded entries of db/seed-claims.ts. Run with
// `npm run db:seed-demo`, or `npm run db:seed-demo -- --clear` to take them all out again.
// Never prints the connection string.

async function main(): Promise<void> {
  const url = process.env.DATABASE_URL_UNPOOLED;
  if (!url) {
    throw new Error("DATABASE_URL_UNPOOLED is not set. Add it to .env.local.");
  }

  const pool = createPool(url);
  try {
    const db = drizzle(pool);
    if (process.argv.includes("--clear")) {
      console.log(`removed ${await clearDemoClaims(db)} seeded entries`);
      return;
    }
    const { dates, claims } = await seedDemoClaims(db, { today: registryToday() });
    console.log(`seeded ${claims} entries across ${dates} dates`);
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "seeding failed");
  process.exitCode = 1;
});
