import { describe, expect, it } from "vitest";

import { PRIVACY_FORM } from "@/lib/i18n/copy/legal";
import { parseEntryReference, parsePrivacyRequest } from "@/lib/privacy/request";

const PRIVACY_MESSAGES = PRIVACY_FORM.en.refused;

// A request about a name, or about one's data, sent from the privacy page.
describe("a reference to an entry", () => {
  it("reads a link to the entry, its notation, or its registry number", () => {
    expect(parseEntryReference("https://minutestamp.com/minute/2027-03-14/09:41")).toBe("2027-03-14 · 09:41");
    expect(parseEntryReference("/minute/2027-03-14/09%3A41")).toBe("2027-03-14 · 09:41");
    expect(parseEntryReference("2027-03-14 · 09:41 · #582")).toBe("2027-03-14 · 09:41");
    expect(parseEntryReference(" 2027-03-14 09:41 ")).toBe("2027-03-14 · 09:41");
    expect(parseEntryReference("ms-000342")).toBe("MS-000342");
    expect(parseEntryReference("MS-DEV-20271225-0004")).toBe("MS-DEV-20271225-0004");
  });

  it("refuses what names no entry", () => {
    for (const text of ["", "my birthday", "2051-01-01 09:41", "2027-03-14 24:00", "MS-", "https://example.com/", "/minute/2027-03-14/%E0%A4%A"]) {
      expect(parseEntryReference(text), text).toBeNull();
    }
  });
});

describe("a privacy request", () => {
  const name = { kind: "name", entry: "2027-03-14 · 09:41 · #582", relation: "someone-else", details: "", reply: "" };

  it("about a name, needs the entry and whose name it is", () => {
    expect(parsePrivacyRequest(name)).toEqual({
      ok: true,
      request: { kind: "name", entry: "2027-03-14 · 09:41", relation: "someone-else", details: null, reply: null },
    });
    expect(parsePrivacyRequest({ ...name, entry: "" })).toEqual({ ok: false, field: "entry", message: PRIVACY_MESSAGES.entry });
    expect(parsePrivacyRequest({ ...name, relation: "" })).toEqual({ ok: false, field: "relation", message: PRIVACY_MESSAGES.relation });
  });

  it("about anything else, needs the details, and the entry only if one is named", () => {
    expect(parsePrivacyRequest({ kind: "other", entry: "", relation: "", details: "Please tell me what you keep.", reply: "a@b.co" })).toEqual({
      ok: true,
      request: { kind: "other", entry: null, relation: null, details: "Please tell me what you keep.", reply: "a@b.co" },
    });
    expect(parsePrivacyRequest({ kind: "other", entry: "", relation: "", details: " ", reply: "" })).toEqual({
      ok: false,
      field: "details",
      message: PRIVACY_MESSAGES.details,
    });
  });

  it("keeps a reply address only when it looks like one, and bounds what is written", () => {
    expect(parsePrivacyRequest({ ...name, reply: "not an address" })).toEqual({ ok: false, field: "reply", message: PRIVACY_MESSAGES.reply });
    expect(parsePrivacyRequest({ ...name, details: "x".repeat(1001) })).toEqual({ ok: false, field: "details", message: "Keep the details under 1000 characters." });
    expect(parsePrivacyRequest({ ...name, kind: "refund" })).toEqual({ ok: false, field: "kind", message: PRIVACY_MESSAGES.kind });
  });

  it("reads only strings, whatever arrives", () => {
    expect(parsePrivacyRequest({ kind: ["name"], entry: 42 })).toMatchObject({ ok: false, field: "kind" });
  });
});

describe("a privacy request from an Arabic page", () => {
  it("is refused in Arabic, and read the same way", () => {
    expect(parsePrivacyRequest({ kind: "name", entry: "/ar/minute/2027-03-14/09:41", relation: "", details: "", reply: "" }, "ar")).toEqual({
      ok: false,
      field: "relation",
      message: "قل إن كان الاسم اسمك أو اسم شخص آخر.",
    });
    expect(parsePrivacyRequest({ kind: "name", entry: "", relation: "mine" }, "ar")).toMatchObject({ field: "entry", message: PRIVACY_FORM.ar.refused.entry });
    expect(parsePrivacyRequest({ kind: "other", details: "x".repeat(1001) }, "ar")).toMatchObject({ message: "اجعل التفاصيل أقل من 1000 حرف." });
  });
});
