import { describe, expect, it } from "vitest";

import { bannedWordsIn } from "@/lib/certificate/banned-words";
import { managePath, receipt, sendReceipt } from "@/lib/claims/receipt";
import type { Mail, Mailer } from "@/lib/mail/mailer";

// The receipt every entry gets (an immediate receipt with the
// exact charge), carrying the private link M2d promises, from which a registrant can hide
// their name at any time.

const site = new URL("https://minutestamp.example");

const entry = {
  registryNumber: "MS-000342",
  date: "2027-03-14",
  minuteIndex: 581,
  displayName: "M. Okafor",
  namePublic: true,
  priceCents: 1100,
  currency: "USD",
  manageToken: "7b3c9d1e5f204a8cb6d2e1f0a9c8b7d6",
  stampedAt: "2026-09-20T10:15:42.000Z",
  isGift: false,
};

function recorder(): Mailer & { sent: Mail[] } {
  const sent: Mail[] = [];
  return { sent, async send(mail) { sent.push(mail); } };
}

describe("the receipt", () => {
  it("names what was entered, what it cost, and where its page is", () => {
    const { subject, text } = receipt(entry, site);
    expect(subject).toBe("Entry MS-000342: 2027-03-14 · 09:41 · #582");
    expect(text).toContain("Minute 09:41 of 14 March 2027 is entered in the registry.");
    expect(text).toContain("Paid: $11 USD");
    expect(text).toContain("Entered: 20 September 2026 at 10:15 UTC");
    expect(text).toContain("https://minutestamp.example/minute/2027-03-14/09:41");
  });

  it("carries the private link, and says what it is for", () => {
    const { text } = receipt(entry, site);
    expect(text).toContain(`https://minutestamp.example/manage/${entry.manageToken}`);
    expect(text).toContain("hide the name");
    expect(managePath(entry.manageToken)).toBe(`/manage/${entry.manageToken}`);
  });

  // A gift's card is on the private page, and the receipt says so.
  it("says where a gift's card is, and says nothing of one otherwise", () => {
    expect(receipt(entry, site).text).not.toContain("card");
    const gift = receipt({ ...entry, isGift: true }, site).text;
    expect(gift).toContain("Its gift card, to print at 10 × 15 cm or to send, is on the private page below.");
  });

  it("says what will happen to the name, either way", () => {
    expect(receipt(entry, site).text).toContain("The name shows on the entry once a person has read it.");
    expect(receipt({ ...entry, namePublic: false }, site).text).toContain("The name stays off the entry page, as you chose.");
  });

  // The certificate that carries a withheld name is on the private page; the public
  // page's carries none, so the receipt does not send the registrant there for it.
  it("says a withheld name's certificate is on the private page, not on the public one", () => {
    const shown = receipt(entry, site).text;
    expect(shown).toContain("Its page, with the certificate to download: https://minutestamp.example/minute/2027-03-14/09:41");

    const withheld = receipt({ ...entry, namePublic: false }, site).text;
    expect(withheld).toContain("Your certificate carries it, on the private page below.");
    expect(withheld).toContain("Its page in the registry: https://minutestamp.example/minute/2027-03-14/09:41");
    expect(withheld).not.toContain("with the certificate to download");
    expect(withheld.indexOf("on the private page below")).toBeLessThan(withheld.indexOf(`/manage/${entry.manageToken}`));
  });

  it("goes to the address the payment carried, and nowhere without one", async () => {
    const mailer = recorder();
    expect(await sendReceipt(entry, { mailer, to: "buyer@example.com", site })).toBe("sent");
    expect(mailer.sent[0]).toMatchObject({ to: "buyer@example.com", subject: expect.stringContaining("MS-000342") });

    expect(await sendReceipt(entry, { mailer, to: null, site })).toBe("skipped");
    expect(await sendReceipt(entry, { mailer: null, to: "buyer@example.com", site })).toBe("skipped");
    expect(mailer.sent).toHaveLength(1);
  });

  it("uses none of the words the product never uses", () => {
    for (const namePublic of [true, false]) {
      const { subject, text } = receipt({ ...entry, namePublic }, site);
      expect(bannedWordsIn("en", `${subject}\n${text}`)).toEqual([]);
    }
  });
});
