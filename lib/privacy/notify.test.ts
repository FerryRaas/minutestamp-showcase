import { describe, expect, it } from "vitest";

import { bannedWordsIn } from "@/lib/certificate/banned-words";
import type { Mail, Mailer } from "@/lib/mail/mailer";
import { notifyOwner, privacyNotice } from "@/lib/privacy/notify";
import type { PrivacyRequest } from "@/lib/privacy/request";

const receivedAt = new Date("2026-09-19T19:36:00Z");
const nameRequest: PrivacyRequest = { kind: "name", entry: "2027-03-14 · 09:41", relation: "someone-else", details: "Not my family.", reply: "sender@example.com" };

function recorder(): Mailer & { sent: Mail[] } {
  const sent: Mail[] = [];
  return { sent, async send(mail) { sent.push(mail); } };
}

// The owner is told of each request, in their own inbox, which nobody else sees.
describe("the owner's notice of a request", () => {
  it("says what is asked, about which entry, and how to answer", () => {
    const notice = privacyNotice(nameRequest, receivedAt);
    expect(notice.subject).toBe("Privacy request: a name on 2027-03-14 · 09:41");
    expect(notice.text).toContain("A name on an entry, someone else's.");
    expect(notice.text).toContain("Entry: 2027-03-14 · 09:41 (/minute/2027-03-14/09:41)");
    expect(notice.text).toContain("Not my family.");
    expect(notice.text).toContain("Answer to: sender@example.com");
    expect(notice.text).toContain("Received 19 September 2026 at 19:36 UTC.");
    expect(notice.text).toContain("Due within 2 days.");
  });

  // Invariant 7 holds in emails too, even one only the owner reads.
  it("uses none of the words the product never uses", () => {
    for (const relation of ["mine", "someone-else"] as const) {
      const { subject, text } = privacyNotice({ ...nameRequest, relation, details: null }, receivedAt);
      expect(bannedWordsIn("en", `${subject}\n${text}`)).toEqual([]);
    }
    expect(privacyNotice({ ...nameRequest, relation: "mine" }, receivedAt).text).toContain("A name on an entry, the sender's.");
  });

  it("says when no answer is possible, and when no entry is named", () => {
    const notice = privacyNotice({ kind: "other", entry: null, relation: null, details: "What do you keep?", reply: null }, receivedAt);
    expect(notice.subject).toBe("Privacy request: about their data");
    expect(notice.text).toContain("No address was given, so no answer can be sent.");
    expect(notice.text).not.toContain("Entry:");
  });

  it("is sent to the inbox, with replies going to the sender", async () => {
    const mailer = recorder();
    expect(await notifyOwner(nameRequest, { mailer, inbox: "owner@example.com", now: receivedAt })).toBe("sent");
    expect(mailer.sent[0]).toMatchObject({ to: "owner@example.com", replyTo: "sender@example.com" });
  });

  it("is skipped, not failed, until a mailer and an inbox are configured", async () => {
    expect(await notifyOwner(nameRequest, { mailer: null, inbox: "owner@example.com", now: receivedAt })).toBe("skipped");
    expect(await notifyOwner(nameRequest, { mailer: recorder(), inbox: undefined, now: receivedAt })).toBe("skipped");
  });
});
