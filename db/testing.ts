import { fileURLToPath } from "node:url";

import { PGlite } from "@electric-sql/pglite";
import { citext } from "@electric-sql/pglite/contrib/citext";
import { drizzle, type PgliteDatabase } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";

import { claims } from "@/db/schema";
import { seedMinutes } from "@/db/seed";

// Test helpers only. Never imported by application code.

const MIGRATIONS = fileURLToPath(new URL("./migrations", import.meta.url));

/** A fresh in-process Postgres with every migration applied and the minutes seeded. */
export async function createTestDatabase(): Promise<{ client: PGlite; db: PgliteDatabase }> {
  const client = new PGlite({ extensions: { citext } });
  const db = drizzle(client);
  await migrate(db, { migrationsFolder: MIGRATIONS });
  await seedMinutes(db);
  return { client, db };
}

let registrySequence = 0;

/**
 * A valid claim row, overridable field by field. Registry numbers never repeat, and are
 * always named here, although the database allocates them from its sequence, so a
 * test can find the row it just wrote.
 */
export function testClaim(
  overrides: Partial<typeof claims.$inferInsert> = {},
): typeof claims.$inferInsert & { registryNumber: string } {
  registrySequence += 1;
  return {
    claimDate: "2027-03-14",
    minuteIndex: 581,
    displayName: "Test registrant",
    registryNumber: `MS-${String(registrySequence).padStart(6, "0")}`,
    priceCents: 700,
    priceReason: "standard minute, standard date, catalogue",
    proximityBand: "catalogue",
    ...overrides,
  };
}
