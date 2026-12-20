import type { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import type { PgliteDatabase } from "drizzle-orm/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { claims, payments } from "@/db/schema";
import { createTestDatabase, testClaim } from "@/db/testing";
import { anniversaryDays, anniversaryMail, sendAnniversaries } from "@/lib/anniversary/anniversary";
import { SITE_LANGUAGES } from "@/lib/i18n/languages";
import type { Mail, Mailer } from "@/lib/mail/mailer";

// The yearly note goes to the buyer who asked for it, once a year, on the date of the
// minute, and to no one else.

let client: PGlite;
let db: PgliteDatabase;
const site = new URL("https://minutestamp.com");

beforeAll(async () => {
  ({ client, db } = await createTestDatabase());
});
afterAll(async () => {
  await client.close();
});
beforeEach(async () => {
  await db.delete(claims);
  await db.delete(payments);
});

function recorder(failing = false): Mailer & { readonly sent: Mail[] } {
  const sent: Mail[] = [];
  return {
    sent,
    async send(mail) {
      if (failing) throw new Error("refused");
      sent.push(mail);
    },
  };
}

let reference = 0;
async function entry(overrides: Partial<typeof claims.$inferInsert> = {}, email: string | null = "buyer@example.com") {
  reference += 1;
  const [payment] = await db
    .insert(payments)
    .values({ provider: "paddle", providerRef: `txn_${reference}`, amountCents: 800, currency: "USD", status: "succeeded", buyerEmail: email })
    .returning({ id: payments.id });
  await db.insert(claims).values(testClaim({ status: "active", paymentId: payment.id, anniversaryOptIn: true, claimDate: "2019-03-14", ...overrides }));
}

describe("which dates are an anniversary today", () => {
  it("is the same month and day, and 29 February is kept on 28 February in a common year", () => {
    expect(anniversaryDays("2027-03-14")).toEqual(["03-14"]);
    expect(anniversaryDays("2027-02-28")).toEqual(["02-28", "02-29"]);
    expect(anniversaryDays("2028-02-28")).toEqual(["02-28"]);
    expect(anniversaryDays("2028-02-29")).toEqual(["02-29"]);
  });
});

describe("the daily send", () => {
  it("sends to the buyer who asked, on the date, and a second run the same day sends nothing", async () => {
    await entry();
    const mailer = recorder();
    expect(await sendAnniversaries(db, { mailer, site, today: "2027-03-14" })).toEqual({ sent: 1, failed: 0 });
    expect(mailer.sent[0].to).toBe("buyer@example.com");
    expect(await sendAnniversaries(db, { mailer, site, today: "2027-03-14" })).toEqual({ sent: 0, failed: 0 });
    expect(mailer.sent).toHaveLength(1);
    // The next year it comes again.
    expect(await sendAnniversaries(db, { mailer, site, today: "2028-03-14" })).toEqual({ sent: 1, failed: 0 });
  });

  it("does not send to a buyer who did not ask, an entry not active, another date, or the year of the minute itself", async () => {
    await entry({ anniversaryOptIn: false }, "a@example.com");
    await entry({ status: "refunded", claimDate: "2019-03-14", minuteIndex: 582 }, "b@example.com");
    await entry({ claimDate: "2019-03-15", minuteIndex: 583 }, "c@example.com");
    await entry({ claimDate: "2027-03-14", minuteIndex: 584 }, "d@example.com");
    await entry({ minuteIndex: 585 }, null);
    const mailer = recorder();
    expect(await sendAnniversaries(db, { mailer, site, today: "2027-03-14" })).toEqual({ sent: 0, failed: 0 });
  });

  it("sends a 29 February entry on 28 February in a common year", async () => {
    await entry({ claimDate: "2020-02-29" });
    const mailer = recorder();
    expect(await sendAnniversaries(db, { mailer, site, today: "2027-02-28" })).toEqual({ sent: 1, failed: 0 });
  });

  it("gives the year back when the mail fails, so the next run tries again", async () => {
    await entry();
    expect(await sendAnniversaries(db, { mailer: recorder(true), site, today: "2027-03-14" })).toEqual({ sent: 0, failed: 1 });
    const [row] = await db.select({ year: claims.anniversaryLastYear }).from(claims).where(eq(claims.claimDate, "2019-03-14"));
    expect(row.year).toBeNull();
    expect(await sendAnniversaries(db, { mailer: recorder(), site, today: "2027-03-14" })).toEqual({ sent: 1, failed: 0 });
  });

  it("does nothing without a mailer", async () => {
    await entry();
    expect(await sendAnniversaries(db, { mailer: null, site, today: "2027-03-14" })).toEqual({ sent: 0, failed: 0 });
  });
});

describe("the note", () => {
  it.each(SITE_LANGUAGES)("in %s names the minute, the page and the private page, and how to stop", (language) => {
    const mail = anniversaryMail(
      { registryNumber: "MS-000001", date: "2019-03-14", minuteIndex: 581, displayName: "Sam", manageToken: "a".repeat(32), siteLanguage: language },
      site,
    );
    expect(mail.text).toContain("09:41");
    expect(mail.text).toContain(`/manage/${"a".repeat(32)}`);
    expect(mail.text).toContain("https://minutestamp.com/");
    expect(mail.subject).toContain("2019-03-14 · 09:41 · #582");
    expect(mail.direction).toBe(language === "ar" ? "rtl" : "ltr");
  });
});
