import { describe, expect, it } from "vitest";

import { certificateText } from "@/lib/certificate/copy";
import { CERTIFICATE_LANGUAGES } from "@/lib/certificate/languages";
import { CERTIFICATE_SIZES, type CertificateFormat, type CertificateModel } from "@/lib/certificate/model";
import { GIFT_CARD_SIZE, giftCardFor } from "@/lib/certificate/gift-card";
import { loadCertificateTokens } from "@/lib/certificate/palette";
import {
  LANDSCAPE_SAFE_SQUARE,
  composeCertificate,
  composeGiftCard,
  composeMinuteCard,
  qrCodeSvg,
  renderGiftCard,
  renderCertificate,
  renderMinuteCard,
  type Composition,
  type Layer,
} from "@/lib/certificate/render";
import { setParagraph } from "@/lib/certificate/text/layout";
import { themePalette } from "@/lib/certificate/themes";
import { defaultOccasionsConfig } from "@/lib/occasions/catalogue";

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function pngSize(buffer: ArrayBuffer): { width: number; height: number } {
  const bytes = new Uint8Array(buffer);
  expect(Array.from(bytes.slice(0, 8))).toEqual(PNG_SIGNATURE);
  const view = new DataView(buffer);
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

const english: CertificateModel = {
  kind: "entry",
  date: "2027-03-14",
  minuteIndex: 581,
  registryNumber: "MS-000342",
  displayName: "M. Okafor",
  stampedAt: "2026-09-01T10:15:42.000Z",
  isFirstOnDate: true,
  occasion: null,
  language: "en",
};
const arabic: CertificateModel = { ...english, displayName: "عائلة الحداد", occasion: "eid-al-fitr", language: "ar" };
const long: CertificateModel = { ...english, displayName: "Maximilian Alexander von Hohenzollern-Sigmaringen und Veringen" };
const longArabic: CertificateModel = { ...arabic, displayName: "عبد الرحمن بن عبد العزيز آل الحداد وأبناؤه وبناته" };
const card = { date: "2027-02-14", minuteIndex: 581 };

function layer(composition: Composition, id: string): Layer {
  const found = composition.layers.find((candidate) => candidate.id === id);
  if (found === undefined) throw new Error(`no ${id} layer`);
  return found;
}

const overlaps = (a: Layer, b: Layer) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

describe("rendering", () => {
  it.each(["portrait", "og", "instagram"] satisfies CertificateFormat[])(
    "draws the %s certificate as a PNG at its published size, in every language",
    async (format) => {
      for (const model of [english, arabic]) {
        expect(pngSize(await renderCertificate(model, format))).toEqual(CERTIFICATE_SIZES[format]);
      }
    },
    60_000,
  );

  it("draws the card of a minute with no entry at the link preview size", async () => {
    expect(pngSize(await renderMinuteCard(card))).toEqual(CERTIFICATE_SIZES.og);
  }, 60_000);
});

describe("composition", () => {
  it("sets every word, in both languages, without a missing glyph", async () => {
    const models = [english, arabic, long, longArabic, { ...english, displayName: null }, { ...arabic, displayName: null }];
    const compositions = await Promise.all([
      ...models.flatMap((model) => (["portrait", "og"] as const).map((format) => composeCertificate(model, format))),
      composeMinuteCard(card),
    ]);
    for (const composition of compositions) expect(composition.missingGlyphs).toBe(0);
  }, 60_000);

  it("can draw every occasion's label in both languages", async () => {
    const occasions = [...defaultOccasionsConfig.dated, ...defaultOccasionsConfig.personal, ...defaultOccasionsConfig.buyerDated];
    for (const language of CERTIFICATE_LANGUAGES) {
      for (const occasion of occasions) {
        const { label, direction } = certificateText({ ...english, occasion: occasion.id, language });
        const typeface = language === "ar" ? "arabic-sans" : "sans";
        const set = await setParagraph({ spans: [{ text: label }], typeface, size: 19, direction, color: "black", maxWidth: 2000 });
        expect(set.missingGlyphs, `${occasion.id} in ${language}`).toBe(0);
      }
    }
  }, 60_000);

  it("keeps the label, date, time and name of a link preview inside the square WhatsApp crops to", async () => {
    const compositions = [await composeCertificate(long, "og"), await composeCertificate(longArabic, "og"), await composeMinuteCard(card)];
    for (const composition of compositions) {
      for (const id of ["label", "date", "time"]) {
        const piece = layer(composition, id);
        expect(piece.x, id).toBeGreaterThanOrEqual(LANDSCAPE_SAFE_SQUARE.left);
        expect(piece.x + piece.width, id).toBeLessThanOrEqual(LANDSCAPE_SAFE_SQUARE.right);
      }
    }
    for (const composition of compositions.slice(0, 2)) {
      const name = layer(composition, "name");
      expect(name.x).toBeGreaterThanOrEqual(LANDSCAPE_SAFE_SQUARE.left);
      expect(name.x + name.width).toBeLessThanOrEqual(LANDSCAPE_SAFE_SQUARE.right);
    }
  }, 60_000);

  it("keeps a long registry number inside its column of the link preview", async () => {
    for (const model of [english, arabic]) {
      const composition = await composeCertificate({ ...model, registryNumber: "MS-DEV-20270214-0742" }, "og");
      const number = layer(composition, "registry-number");
      const [left, right] = model.language === "ar" ? [36, LANDSCAPE_SAFE_SQUARE.left] : [LANDSCAPE_SAFE_SQUARE.right, 1164];
      expect(number.x, model.language).toBeGreaterThanOrEqual(left);
      expect(number.x + number.width, model.language).toBeLessThanOrEqual(right);
    }
  }, 60_000);

  it("never lets the words of a portrait certificate run into the day grid", async () => {
    for (const model of [english, arabic, long, longArabic]) {
      const composition = await composeCertificate(model, "portrait");
      const grid = layer(composition, "grid");
      for (const id of ["body", "stamp", "registry-label", "registry-number", "disclosure"]) {
        expect(overlaps(layer(composition, id), grid), `${id} of ${model.displayName}`).toBe(false);
      }
    }
  }, 60_000);

  it("mirrors the Arabic certificate: registry number on the right, grid on the left", async () => {
    const leftToRight = await composeCertificate(english, "portrait");
    const rightToLeft = await composeCertificate(arabic, "portrait");
    expect(layer(leftToRight, "registry-number").x).toBeLessThan(layer(leftToRight, "grid").x);
    expect(layer(rightToLeft, "registry-number").x).toBeGreaterThan(layer(rightToLeft, "grid").x);
  }, 60_000);
});

// The gift card, 10 x 15 cm, with a QR code to the entry's page.
describe("the gift card", () => {
  const gift = {
    registryNumber: "MS-000342",
    date: "2027-03-14",
    minuteIndex: 581,
    displayName: "Layla",
    message: "Welcome, little one",
    occasion: "birth",
    certificateLanguage: "en" as const,
    giftFrom: "Mum and Dad",
  };
  const site = new URL("https://minutestamp.com");
  const cards = [
    gift,
    { ...gift, displayName: "ليلى", message: "كل عام وأنتِ بخير، يا نور البيت", giftFrom: "ماما وبابا", occasion: "eid-al-fitr", certificateLanguage: "ar" as const },
    { ...gift, occasion: null, message: null, giftFrom: null },
    { ...gift, displayName: long.displayName ?? "", message: "x ".repeat(70).trim(), occasion: "national-sa-saudi-national-day" },
  ];

  it("is drawn at 1200 x 1800", async () => {
    expect(pngSize(await renderGiftCard(giftCardFor(gift, site)))).toEqual(GIFT_CARD_SIZE);
  }, 60_000);

  it("sets every word, in both languages and at its longest, without a missing glyph, and keeps each inside the frame", async () => {
    for (const claim of cards) {
      const composition = await composeGiftCard(giftCardFor(claim, site));
      expect(composition.missingGlyphs).toBe(0);
      expect(composition.layers.some((layer) => layer.id === "qr")).toBe(true);
      for (const layer of composition.layers.filter((each) => each.id !== "frame")) {
        expect(layer.x, layer.id).toBeGreaterThanOrEqual(64);
        expect(layer.x + layer.width, layer.id).toBeLessThanOrEqual(GIFT_CARD_SIZE.width - 64);
        expect(layer.y + layer.height, layer.id).toBeLessThanOrEqual(GIFT_CARD_SIZE.height - 64);
      }
    }
  }, 60_000);

  it("draws the QR code dark on the lighter of the design's two colours, on a light design and a dark one", async () => {
    const tokens = await loadCertificateTokens();
    const light = themePalette("birth", tokens);
    const dark = themePalette("eid-al-fitr", tokens);
    expect(qrCodeSvg("https://minutestamp.com/minute/2027-03-14/09:41", 264, light).svg).toContain(`fill="${light.bg}"/>`);
    expect(qrCodeSvg("https://minutestamp.com/minute/2027-03-14/09:41", 264, dark).svg).toContain(`fill="${dark.ink}"/>`);
  });
});

// The line chosen for the minute is set under the stamp, in the certificate's own quotation
// marks, and made to fit the room above the registry number and the grid, whatever its length
// or its script. Nothing may cross the layers below it.
describe("the message on the certificate", () => {
  const LINES: Readonly<Record<string, string>> = {
    en: "For the morning you arrived, the quiet before the rain, and every minute since that has been better for it, with love always.",
    ar: "للصباح الذي وصلتِ فيه، والسكون الذي سبق المطر، ولكل دقيقة صارت أجمل بعده، بكل حبنا دائمًا، وإلى الأبد.",
    fr: "Pour le matin où tu es arrivée, le calme d'avant la pluie, et chaque minute depuis qui en a été plus belle, avec tout notre amour.",
    es: "Por la mañana en que llegaste, la calma antes de la lluvia y cada minuto desde entonces que ha sido mejor por ello, con todo nuestro amor.",
    zh: "献给你到来的那个早晨，雨前的宁静，以及此后每一分更美好的时光。永远爱你。献给你到来的那个早晨，雨前的宁静，以及此后每一分更美好的时光。",
    ja: "あなたが生まれた朝のために。雨の前の静けさと、それからのすべての1分のために。いつまでも愛をこめて。あなたが生まれた朝のために。",
  };

  it.each(CERTIFICATE_LANGUAGES)("sets a long line in %s without a missing glyph, clear of the registry number and the grid", async (language) => {
    const message = LINES[language].slice(0, 140);
    const composition = await composeCertificate({ ...english, language, message }, "portrait");
    expect(composition.missingGlyphs).toBe(0);
    const set = layer(composition, "message");
    expect(set.y).toBeGreaterThan(layer(composition, "stamp").y);
    for (const below of ["registry-label", "registry-number", "grid", "disclosure"]) {
      expect(overlaps(set, layer(composition, below)), `${language} against ${below}`).toBe(false);
    }
    expect(set.x).toBeGreaterThan(60);
    expect(set.x + set.width).toBeLessThan(1140);
  }, 60_000);

  it("draws nothing for a certificate with no message, and draws the same one on the Instagram size", async () => {
    expect((await composeCertificate(english, "portrait")).layers.some((candidate) => candidate.id === "message")).toBe(false);
    expect((await composeCertificate({ ...english, message: "A line." }, "instagram")).layers.some((candidate) => candidate.id === "message")).toBe(true);
  }, 60_000);
});
