import type { PGlite } from "@electric-sql/pglite";
import type { PgliteDatabase } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { privacyRequests } from "@/db/schema";
import { createTestDatabase } from "@/db/testing";
import { createDatabaseStore, createMemoryStore } from "@/lib/privacy/store";

let client: PGlite;
let db: PgliteDatabase;

beforeAll(async () => {
  ({ client, db } = await createTestDatabase());
});

afterAll(async () => {
  await client.close();
});

// Every request is kept, open, for the owner to review.
describe("the privacy request store", () => {
  it("keeps a request in the database, open", async () => {
    await createDatabaseStore(db).keep({ kind: "name", entry: "2027-03-14 · 09:41", relation: "someone-else", details: null, reply: "a@b.co" });
    const rows = await db.select().from(privacyRequests);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ kind: "name", entry: "2027-03-14 · 09:41", relation: "someone-else", details: null, replyEmail: "a@b.co", status: "open" });
  });

  it("refuses a kind or relation the form cannot send", async () => {
    await expect(db.insert(privacyRequests).values({ kind: "refund" })).rejects.toThrow();
    await expect(db.insert(privacyRequests).values({ kind: "name", relation: "cousin" })).rejects.toThrow();
  });

  it("keeps requests in memory where the site runs on fake claims", async () => {
    const store = createMemoryStore();
    await store.keep({ kind: "other", entry: null, relation: null, details: "What do you keep?", reply: null });
    expect(store.kept).toHaveLength(1);
  });
});
