import { describe, expect, it } from "vitest";

import {
  CERTIFICATE_SIZES,
  certificateFor,
  certificateFromEntryView,
  certificatePath,
  certificateVersion,
  minuteCardPath,
  minuteCardVersion,
  parseCertificateFile,
  parseMinuteCardFile,
  parsePrivateCertificateFile,
  privateCertificatePath,
  registrantCertificateFor,
  registrantCertificateIsPublic,
  registrantCertificatePaths,
} from "@/lib/certificate/model";
import { composeMinuteView } from "@/lib/registry/read";
import type { ClaimRecord } from "@/lib/registry/source";

function claim(overrides: Partial<ClaimRecord> = {}): ClaimRecord {
  return {
    status: "active",
    registryNumber: "MS-000342",
    displayName: "M. Okafor",
    message: "For the morning it began.",
    moderation: "approved",
    isFirstOnDate: true,
    certificateUrl: null,
    stampedAt: "2026-09-01T10:15:42.000Z",
    occasion: null,
    certificateLanguage: "en",
    namePublic: true, messagePublic: true,
    ...overrides,
  };
}

describe("certificate sizes", () => {
  it("are portrait for download, landscape for link previews, 4:5 for Instagram", () => {
    expect(CERTIFICATE_SIZES).toEqual({
      portrait: { width: 1200, height: 1500 },
      og: { width: 1200, height: 630 },
      instagram: { width: 1080, height: 1350 },
    });
  });
});

describe("the certificate model", () => {
  const entry = { date: "2027-03-14", minuteIndex: 581 };

  it("carries only what the certificate shows, its occasion and its language included", () => {
    expect(certificateFor({ ...entry, claim: claim({ occasion: "birth", certificateLanguage: "ar" }) })).toEqual({
      kind: "entry",
      date: "2027-03-14",
      minuteIndex: 581,
      registryNumber: "MS-000342",
      displayName: "M. Okafor",
      message: "For the morning it began.",
      stampedAt: "2026-09-01T10:15:42.000Z",
      isFirstOnDate: true,
      occasion: "birth",
      language: "ar",
    });
  });

  it("leaves out a name moderation has not approved (invariant 9)", () => {
    for (const moderation of ["pending", "rejected"]) {
      expect(certificateFor({ ...entry, claim: claim({ moderation }) }).displayName).toBeNull();
    }
  });

  // The public certificate, the one link previews show, carries only a name its
  // registrant chose to show. The certificate with a withheld name is theirs alone.
  it("leaves out a name its registrant chose not to show", () => {
    expect(certificateFor({ ...entry, claim: claim({ namePublic: false }) }).displayName).toBeNull();
  });

  it("can be drawn in another language, as the English download is", () => {
    const arabic = certificateFor({ ...entry, claim: claim({ certificateLanguage: "ar" }) });
    expect(certificateFor({ ...entry, claim: claim({ certificateLanguage: "ar" }) }, "en")).toEqual({ ...arabic, language: "en" });
  });
});

// Built before opening at the owner's word: the registrant's own certificate carries the
// name they withheld, which the Personalize step, the Review step, the receipt, the private
// page and /privacy all promise. A name they chose to show still waits for moderation.
describe("the registrant's certificate", () => {
  const entry = { date: "2027-03-14", minuteIndex: 581 };

  it("carries the name and the message as they were typed, at once, whatever was chosen for the entry page", () => {
    for (const moderation of ["pending", "approved"]) {
      for (const [namePublic, messagePublic] of [[false, false], [true, false], [true, true]] as const) {
        const held = { ...entry, claim: claim({ namePublic, messagePublic, moderation }) };
        expect(registrantCertificateFor(held)).toEqual({ ...certificateFor(held), displayName: "M. Okafor", message: "For the morning it began." });
      }
    }
  });

  it("is the public certificate only when the name and the message are both shown and approved", () => {
    expect(registrantCertificateIsPublic({ ...entry, claim: claim() })).toBe(true);
    expect(registrantCertificateIsPublic({ ...entry, claim: claim({ message: null }) })).toBe(true);
    for (const overrides of [{ moderation: "pending" }, { namePublic: false, messagePublic: false }, { messagePublic: false }]) {
      expect(registrantCertificateIsPublic({ ...entry, claim: claim(overrides) }), JSON.stringify(overrides)).toBe(false);
    }
  });

  it("gives the public certificate a message only when its registrant chose to show it", () => {
    expect(certificateFor({ ...entry, claim: claim() }).message).toBe("For the morning it began.");
    expect(certificateFor({ ...entry, claim: claim({ messagePublic: false }) }).message).toBeNull();
    expect(certificateFor({ ...entry, claim: claim({ namePublic: false, messagePublic: true }) }).message).toBeNull();
    for (const moderation of ["pending", "rejected"]) expect(certificateFor({ ...entry, claim: claim({ moderation }) }).message).toBeNull();
  });

  it("is found at a private address when it carries a withheld name, and at the public one otherwise", () => {
    const id = "0f8e7d6c-5b4a-4392-8170-6f5e4d3c2b1a";
    const withheld = { ...entry, claim: claim({ namePublic: false, messagePublic: false }) };
    const version = certificateVersion(registrantCertificateFor(withheld));
    expect(registrantCertificatePaths(id, withheld)).toEqual({
      portrait: `/api/private-certificate/${id}.${version}.png`,
      instagram: `/api/private-certificate/${id}.${version}.instagram.png`,
    });

    const shown = { ...entry, claim: claim() };
    const publicVersion = certificateVersion(certificateFor(shown));
    expect(registrantCertificatePaths(id, shown)).toEqual({
      portrait: certificatePath("MS-000342", "portrait", publicVersion),
      instagram: certificatePath("MS-000342", "instagram", publicVersion),
    });
  });

  it("moves to a new version when the message on it changes", () => {
    const held = { ...entry, claim: claim() };
    expect(certificateVersion(certificateFor(held))).not.toBe(certificateVersion(certificateFor({ ...held, claim: claim({ messagePublic: false }) })));
  });

  it("moves to a new address when the name on it changes, and never names the registry number", () => {
    const id = "0f8e7d6c-5b4a-4392-8170-6f5e4d3c2b1a";
    const one = registrantCertificatePaths(id, { ...entry, claim: claim({ namePublic: false }) }).portrait;
    const other = registrantCertificatePaths(id, { ...entry, claim: claim({ namePublic: false, messagePublic: false, displayName: "Layla" }) }).portrait;
    expect(one).not.toBe(other);
    expect(one).not.toContain("MS-000342");
  });

  it("reads its private address back, and nothing else", () => {
    const id = "0f8e7d6c-5b4a-4392-8170-6f5e4d3c2b1a";
    expect(parsePrivateCertificateFile(privateCertificatePath(id, "portrait", "abc123def0").split("/").pop() ?? "")).toEqual({
      claimId: id,
      version: "abc123def0",
      format: "portrait",
    });
    expect(parsePrivateCertificateFile(`${id}.abc123def0.instagram.png`)).toEqual({ claimId: id, version: "abc123def0", format: "instagram" });
    for (const file of [`${id}.abc123def0.og.png`, `${id}.png`, "MS-000342.png", `${id}.abc123def0.en.png`, `${id}.ABC123DEF0.png`]) {
      expect(parsePrivateCertificateFile(file)).toBeNull();
    }
  });
});

describe("the entry page and the certificate route", () => {
  it("build the same certificate, so the page links the version the route serves as immutable", () => {
    const claims = [
      claim(),
      claim({ moderation: "pending" }),
      claim({ isFirstOnDate: false }),
      claim({ occasion: "valentines-day", certificateLanguage: "ar" }),
    ];
    for (const held of claims) {
      const view = composeMinuteView("2027-03-14", 581, held, "2026-09-14");
      expect(view.status).toBe("claimed");
      if (view.status !== "claimed") continue;
      const fromPage = certificateFromEntryView(view);
      const fromRoute = certificateFor({ date: "2027-03-14", minuteIndex: 581, claim: held });
      expect(fromPage).toEqual(fromRoute);
      expect(certificateVersion(fromPage)).toBe(certificateVersion(fromRoute));
      expect(certificateFromEntryView(view, "en")).toEqual(certificateFor({ date: "2027-03-14", minuteIndex: 581, claim: held }, "en"));
    }
  });
});

describe("certificate versions", () => {
  const base = certificateFor({ date: "2027-03-14", minuteIndex: 581, claim: claim({ moderation: "pending" }) });

  it("are a short hash that stays the same for the same certificate", () => {
    expect(certificateVersion(base)).toMatch(/^[0-9a-f]{10}$/);
    expect(certificateVersion(base)).toBe(certificateVersion({ ...base }));
  });

  it("change when anything drawn on the certificate changes", () => {
    const approved = certificateFor({ date: "2027-03-14", minuteIndex: 581, claim: claim() });
    expect(certificateVersion(approved)).not.toBe(certificateVersion(base));
    expect(certificateVersion({ ...base, isFirstOnDate: false })).not.toBe(certificateVersion(base));
    expect(certificateVersion({ ...base, language: "ar" })).not.toBe(certificateVersion(base));
    expect(certificateVersion({ ...base, occasion: "birth" })).not.toBe(certificateVersion(base));
  });
});

describe("certificate URLs", () => {
  it("keep the registry number path from the data model spec, one file per size, versioned", () => {
    expect(certificatePath("MS-000342", "portrait", "abc123def0")).toBe("/api/certificate/MS-000342.png?v=abc123def0");
    expect(certificatePath("MS-000342", "og", "abc123def0")).toBe("/api/certificate/MS-000342.og.png?v=abc123def0");
    expect(certificatePath("MS-000342", "instagram", "abc123def0")).toBe(
      "/api/certificate/MS-000342.instagram.png?v=abc123def0",
    );
  });

  it("name a language only when it is not the entry's own", () => {
    expect(certificatePath("MS-000342", "portrait", "abc123def0", "en")).toBe("/api/certificate/MS-000342.en.png?v=abc123def0");
    expect(certificatePath("MS-000342", "og", "abc123def0", "ar")).toBe("/api/certificate/MS-000342.ar.og.png?v=abc123def0");
  });

  it("read back into a registry number, a size and a language", () => {
    expect(parseCertificateFile("MS-000342.png")).toEqual({ registryNumber: "MS-000342", format: "portrait", language: null });
    expect(parseCertificateFile("MS-000342.og.png")).toEqual({ registryNumber: "MS-000342", format: "og", language: null });
    expect(parseCertificateFile("MS-000342.en.png")).toEqual({ registryNumber: "MS-000342", format: "portrait", language: "en" });
    expect(parseCertificateFile("MS-DEV-20270214-0941.ar.instagram.png")).toEqual({
      registryNumber: "MS-DEV-20270214-0941",
      format: "instagram",
      language: "ar",
    });
  });

  it("refuse anything else", () => {
    const refused = [
      "MS-000342.jpg", "MS-000342", "ms-000342.png", "../MS-000342.png", "MS-000342.big.png", ".png",
      "MS-000342.de.png", "MS-000342.og.en.png", "MS-000342.EN.png",
    ];
    for (const file of refused) {
      expect(parseCertificateFile(file), file).toBeNull();
    }
  });

  it("give a minute with no entry its own preview card, versioned by what it draws", () => {
    expect(minuteCardPath("2027-02-14", 581)).toMatch(/^\/api\/minute-card\/2027-02-14\/0941\.png\?v=[0-9a-f]{10}$/);
    // Valentine's Day draws its label on the card; an ordinary day does not.
    expect(minuteCardVersion({ date: "2027-02-14", minuteIndex: 581 })).not.toBe(minuteCardVersion({ date: "2027-02-15", minuteIndex: 581 }));
    expect(minuteCardVersion({ date: "2027-02-15", minuteIndex: 581 })).toBe(minuteCardVersion({ date: "2027-02-16", minuteIndex: 12 }));
    expect(parseMinuteCardFile("0941.png")).toEqual({ minuteIndex: 581, language: "en" });
    expect(parseMinuteCardFile("0000.png")).toEqual({ minuteIndex: 0, language: "en" });
    // An Arabic card has an address of its own; English has only the plain one.
    expect(parseMinuteCardFile("0941.ar.png")).toEqual({ minuteIndex: 581, language: "ar" });
    expect(parseMinuteCardFile("0941.en.png")).toBeNull();
    expect(minuteCardPath("2027-02-14", 581, "ar")).toMatch(/^\/api\/minute-card\/2027-02-14\/0941\.ar\.png\?v=[0-9a-f]{10}$/);
    expect(minuteCardVersion({ date: "2027-02-14", minuteIndex: 581, language: "ar" })).not.toBe(minuteCardVersion({ date: "2027-02-14", minuteIndex: 581 }));
    for (const file of ["2400.png", "941.png", "09:41.png", "0941.jpg"]) {
      expect(parseMinuteCardFile(file), file).toBeNull();
    }
  });
});
