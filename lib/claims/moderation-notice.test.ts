import { describe, expect, it } from "vitest";

import { moderationNotice, needsReview, notifyNameToReview, type NameToReview } from "@/lib/claims/moderation-notice";
import type { Mail, Mailer } from "@/lib/mail/mailer";

// Raised in the owner's review before opening: a paid name waits in the queue until
// a person reads it, and until then its entry and its certificate read without it. Nothing
// told the owner it was there, so the first buyer could have waited days. Now a notice goes
// to the owner's inbox the moment the payment lands, with the queue's own link.

const SITE = new URL("https://minutestamp.com");
const KEY = "k".repeat(32);

function entry(overrides: Partial<NameToReview> = {}): NameToReview {
  return {
    registryNumber: "MS-000001",
    date: "2027-03-14",
    minuteIndex: 581,
    displayName: "M. Okafor",
    message: "The minute you arrived.",
    namePublic: true,
    moderation: "pending",
    status: "active",
    providerRef: "txn_01test",
    siteLanguage: "en",
    ...overrides,
  };
}

function recordingMailer(sent: Mail[]): Mailer {
  return { send: async (mail) => void sent.push(mail) };
}

describe("which entries wait on a reader", () => {
  it("is an active entry whose name is to be shown and has not been read", () => {
    expect(needsReview(entry())).toBe(true);
  });

  it("is not one whose name is kept off the entry, since no one will read it there", () => {
    expect(needsReview(entry({ namePublic: false }))).toBe(false);
  });

  it("is not one already decided, nor one not yet paid for", () => {
    expect(needsReview(entry({ moderation: "approved" }))).toBe(false);
    expect(needsReview(entry({ moderation: "refused" }))).toBe(false);
    expect(needsReview(entry({ status: "pending" }))).toBe(false);
  });
});

describe("the notice", () => {
  it("names the entry, what was typed, and where to read it", () => {
    const { subject, text } = moderationNotice(entry(), { site: SITE, key: KEY });
    expect(subject).toBe("A name to review: MS-000001");
    expect(text).toContain("MS-000001 · 2027-03-14 · 09:41 · #582");
    expect(text).toContain("https://minutestamp.com/minute/2027-03-14/09:41");
    expect(text).toContain("Name: M. Okafor");
    expect(text).toContain("Message: The minute you arrived.");
    expect(text).toContain(`Review it: https://minutestamp.com/moderation/${KEY}`);
  });

  it("says what waiting costs the buyer, and what refusing it means", () => {
    const { text } = moderationNotice(entry(), { site: SITE, key: KEY });
    expect(text).toContain("the entry and its certificate read without the name");
    expect(text).toContain("txn_01test");
  });

  // The owner reads every name, and one typed on a French or a Spanish page may be in it.
  it("says the page's language the name was typed on", () => {
    expect(moderationNotice(entry(), { site: SITE, key: KEY }).text).toContain("Typed on the English page.");
    expect(moderationNotice(entry({ siteLanguage: "es" }), { site: SITE, key: KEY }).text).toContain("Typed on the Spanish page.");
  });

  it("says so when there is no message", () => {
    expect(moderationNotice(entry({ message: null }), { site: SITE, key: KEY }).text).toContain("Message: none.");
  });

  // The queue has no address without a key long enough to open it, and a link that
  // cannot open anything is worse than none.
  it("gives no link when the queue has no key to open it with", () => {
    for (const key of [undefined, "", "short"]) {
      const { text } = moderationNotice(entry(), { site: SITE, key });
      expect(text).not.toContain("/moderation/");
      expect(text).toContain("MODERATION_KEY");
    }
  });
});

describe("sending it", () => {
  it("goes to the owner's inbox", async () => {
    const sent: Mail[] = [];
    const outcome = await notifyNameToReview(entry(), { mailer: recordingMailer(sent), inbox: "owner@example.com", site: SITE, key: KEY });
    expect(outcome).toBe("sent");
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ to: "owner@example.com", subject: "A name to review: MS-000001" });
  });

  it("sends nothing for an entry no reader waits on", async () => {
    const sent: Mail[] = [];
    const outcome = await notifyNameToReview(entry({ namePublic: false }), { mailer: recordingMailer(sent), inbox: "owner@example.com", site: SITE, key: KEY });
    expect(outcome).toBe("skipped");
    expect(sent).toHaveLength(0);
  });

  it("does nothing until a mailer and an inbox are configured", async () => {
    expect(await notifyNameToReview(entry(), { mailer: null, inbox: "owner@example.com", site: SITE, key: KEY })).toBe("skipped");
    const sent: Mail[] = [];
    expect(await notifyNameToReview(entry(), { mailer: recordingMailer(sent), inbox: undefined, site: SITE, key: KEY })).toBe("skipped");
    expect(sent).toHaveLength(0);
  });
});
