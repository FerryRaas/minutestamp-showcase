import { describe, expect, it } from "vitest";

import type { ClaimInput } from "@/lib/claims/input";
import { CERTIFICATE_SIZES } from "@/lib/certificate/model";
import { PREVIEW_REGISTRY_NUMBER, previewMarkWord, previewModel } from "@/lib/certificate/preview";
import { composeCertificate, composeCertificatePreview, renderCertificatePreview } from "@/lib/certificate/render";

// From the owner's review before opening: a buyer sees their own certificate before
// paying, drawn with their date, minute, occasion, language and name, where until now they
// saw only unnamed samples. It is the certificate's own drawing with one layer more, a mark
// across it, so the preview can never pass for the thing it previews.

const claim: ClaimInput = {
  date: "2027-03-14",
  minuteIndex: 581,
  displayName: "M. Okafor",
  message: "For the morning it began.",
  namePublic: true, messagePublic: true,
  anniversary: false,
  occasion: "birth",
  certificateLanguage: "en",
  isGift: false,
  giftFrom: null,
  siteLanguage: "en",
};
const now = new Date("2026-09-25T12:00:00.000Z");

function pngSize(png: ArrayBuffer): { width: number; height: number } {
  const view = new DataView(png);
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

describe("the model", () => {
  it("is the claim as its certificate will draw it, with the number still to come", () => {
    expect(previewModel(claim, now)).toEqual({
      kind: "entry",
      date: "2027-03-14",
      minuteIndex: 581,
      registryNumber: PREVIEW_REGISTRY_NUMBER,
      displayName: "M. Okafor",
      message: "For the morning it began.",
      stampedAt: "2026-09-25T12:00:00.000Z",
      isFirstOnDate: false,
      occasion: "birth",
      language: "en",
    });
  });

  // The buyer's own certificate carries the name either way; only the entry page
  // withholds it. So the preview draws it whichever they chose.
  it("draws the name whether or not it is to be shown on the entry", () => {
    expect(previewModel({ ...claim, namePublic: false }, now).displayName).toBe("M. Okafor");
  });

  it("gives no number, since the registry allocates one only when the claim is taken", () => {
    expect(PREVIEW_REGISTRY_NUMBER).not.toMatch(/\d/);
  });
});

describe("the mark", () => {
  it("is the certificate's own drawing with one layer more, over the whole of it", async () => {
    const model = previewModel(claim, now);
    const plain = await composeCertificate(model, "portrait");
    const preview = await composeCertificatePreview(model, "portrait");
    expect(preview.layers.slice(0, -1)).toEqual(plain.layers);
    expect(preview.layers.at(-1)).toMatchObject({ id: "preview-mark", x: 0, y: 0, ...CERTIFICATE_SIZES.portrait });
    expect(preview.missingGlyphs).toBe(0);
  }, 60_000);

  it("says preview in the certificate's own language, with no glyph missing", async () => {
    expect(previewMarkWord("en")).toBe("PREVIEW");
    expect(previewMarkWord("ar")).toBe("معاينة");
    const arabic = await composeCertificatePreview(previewModel({ ...claim, displayName: "ليلى الحداد", certificateLanguage: "ar" }, now), "portrait");
    expect(arabic.missingGlyphs).toBe(0);
  }, 60_000);

  it("draws as a PNG at the certificate's size", async () => {
    expect(pngSize(await renderCertificatePreview(previewModel(claim, now)))).toEqual(CERTIFICATE_SIZES.portrait);
  }, 60_000);
});
