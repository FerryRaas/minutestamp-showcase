import { ImageResponse } from "next/og";
import qrcode from "qrcode-generator";

import { certificateText, minuteCardText, type CertificateText } from "@/lib/certificate/copy";
import { GIFT_CARD_SIZE, giftCardText, quoteMessage, type GiftCardModel } from "@/lib/certificate/gift-card";
import type { CertificateLanguage } from "@/lib/certificate/languages";
import {
  CERTIFICATE_SIZES,
  minuteCardOccasion,
  type CertificateFormat,
  type CertificateModel,
  type MinuteCardModel,
} from "@/lib/certificate/model";
import { miniGridSvg, svgDataUri } from "@/lib/certificate/ornament";
import { previewMarkWord } from "@/lib/certificate/preview";
import { loadCertificateTokens } from "@/lib/certificate/palette";
import { setParagraph, type ParagraphSpec, type SetParagraph } from "@/lib/certificate/text/layout";
import { hanFormsOf, type HanForms } from "@/lib/certificate/text/han";
import type { Typeface } from "@/lib/certificate/text/typefaces";
import { themeDrawing, themeFor, themePalette, type Palette } from "@/lib/certificate/themes";

// The certificate as a PNG. Every
// word is set by the text setter and every ornament drawn as SVG; next/og only lays the
// pieces out, so it never has to set a glyph itself.

/** One positioned SVG. */
export type Layer = {
  readonly id: string;
  readonly svg: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
};

export type Composition = {
  readonly width: number;
  readonly height: number;
  readonly background: string;
  readonly layers: readonly Layer[];
  /** Glyphs no font could draw, across every piece of text. */
  readonly missingGlyphs: number;
};

export type Anchor = { readonly x: number; readonly baseline: number; readonly align: "left" | "center" | "right" };

const loadTokens = loadCertificateTokens;

/**
 * The forms Chinese and Japanese characters are drawn in: a Chinese or a Japanese
 * certificate's own; on a certificate in another language, Japanese for words with kana, as a
 * Japanese name has, and Chinese otherwise.
 */
function formsFor(language: CertificateLanguage, ...texts: readonly (string | null)[]): HanForms {
  return language === "zh" || language === "ja" ? language : hanFormsOf(texts.filter((text) => text !== null).join(""));
}

/** The type of each piece, by certificate language. Arabic runs a little larger to match. */
function typeFor(language: CertificateLanguage) {
  const arabic = language === "ar";
  const sans: Typeface = arabic ? "arabic-sans" : "sans";
  const serif: Typeface = arabic ? "arabic-serif" : "serif";
  return {
    label: { typeface: sans, scale: arabic ? 1.15 : 1, tracking: 0.08 },
    date: arabic ? { typeface: serif, scale: 1.35, tracking: 0 } : { typeface: sans, scale: 1, tracking: 0.08 },
    body: { typeface: serif, scale: arabic ? 1.1 : 1, lineHeight: arabic ? 1.65 : 1.35 },
    small: { typeface: sans, scale: arabic ? 1.25 : 1, tracking: arabic ? 0 : 0.08 },
  };
}

export type Placed = SetParagraph & { readonly x: number; readonly y: number };

/** Layers placed one by one: text by its baseline, drawings by their box. The link previews use it too (lib/share). */
export class Canvas {
  readonly layers: Layer[] = [];
  missingGlyphs = 0;

  async text(id: string, spec: ParagraphSpec, anchor: Anchor): Promise<Placed> {
    const set = await setParagraph(spec);
    const x = anchor.align === "center" ? anchor.x - set.width / 2 : anchor.align === "right" ? anchor.x - set.width : anchor.x;
    const y = anchor.baseline - set.baseline;
    this.layers.push({ id, svg: set.svg, x, y, width: set.width, height: set.height });
    this.missingGlyphs += set.missingGlyphs;
    return { ...set, x, y };
  }

  /** Sets one line, shrinking it until it fits `maxWidth`. */
  async fitted(id: string, spec: ParagraphSpec, anchor: Anchor, maxWidth: number): Promise<Placed> {
    const oneLine = { ...spec, width: "fit" as const, maxWidth: Number.MAX_SAFE_INTEGER };
    const trial = await setParagraph(oneLine);
    const size = trial.width > maxWidth ? (spec.size * maxWidth) / trial.width : spec.size;
    return this.text(id, { ...oneLine, size }, anchor);
  }

  svg(id: string, svg: string, box: { x: number; y: number; width: number; height: number }): void {
    this.layers.push({ id, svg, ...box });
  }
}

const wrap = (width: number, height: number, content: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${content}</svg>`;

/** The frame with its band, and the emblem in its medallion, as one background layer. */
function frame(
  canvas: Canvas,
  theme: string,
  palette: Palette,
  { width, height, inset, band, scale }: { width: number; height: number; inset: number; band: number; scale: number },
  emblem: { cx: number; cy: number; r: number; minuteIndex: number },
): void {
  const drawing = themeDrawing(theme);
  const outer = { x: inset, y: inset, w: width - 2 * inset, h: height - 2 * inset };
  const inner = { x: inset + band, y: inset + band, w: width - 2 * (inset + band), h: height - 2 * (inset + band) };
  const clip = `M${outer.x} ${outer.y}h${outer.w}v${outer.h}h${-outer.w}z M${inner.x} ${inner.y}h${inner.w}v${inner.h}h${-inner.w}z`;
  canvas.svg(
    "frame",
    wrap(
      width,
      height,
      [
        `<defs><clipPath id="band"><path fill-rule="evenodd" d="${clip}"/></clipPath></defs>`,
        `<g clip-path="url(#band)">${drawing.band({ width, height, inset, band, scale, palette })}</g>`,
        `<rect x="${outer.x}" y="${outer.y}" width="${outer.w}" height="${outer.h}" fill="none" stroke="${palette.accent}" stroke-width="${3 * scale}"/>`,
        `<rect x="${inner.x}" y="${inner.y}" width="${inner.w}" height="${inner.h}" fill="none" stroke="${palette.accent}" stroke-width="${1.2 * scale}"/>`,
        drawing.emblem({ ...emblem, palette }),
      ].join(""),
    ),
    { x: 0, y: 0, width, height },
  );
}

/** `FIRST ENTRY`, ruled round, centred on `x`. */
async function firstEntryMark(
  canvas: Canvas,
  words: { text: string; language: CertificateLanguage },
  palette: Palette,
  { x, baseline, size }: { x: number; baseline: number; size: number },
): Promise<void> {
  const type = typeFor(words.language).small;
  const han = formsFor(words.language);
  const set = await canvas.text(
    "first-entry",
    {
      spans: [{ text: words.text, weight: "bold" }], typeface: type.typeface, size: size * type.scale,
      direction: words.language === "ar" ? "rtl" : "ltr", color: palette.accent, maxWidth: 2000, width: "fit", tracking: type.tracking, han,
    },
    { x, baseline, align: "center" },
  );
  const padX = size * 0.9;
  const box = { x: set.x - padX, y: baseline - size * 1.25, width: set.width + 2 * padX, height: size * 1.9 };
  const stroke = Math.max(1, size / 10);
  canvas.svg(
    "first-entry-rule",
    wrap(box.width, box.height, `<rect x="${stroke / 2}" y="${stroke / 2}" width="${box.width - stroke}" height="${box.height - stroke}" fill="none" stroke="${palette.accent}" stroke-width="${stroke}"/>`),
    box,
  );
}

/** The message's sizes, tried largest first, and the line below which it must end, in the portrait's 1200 x 1500 units. */
const MESSAGE_SIZES = [32, 30, 28, 26, 24, 22, 20] as const;
const MESSAGE_BOTTOM = 1196;

/** Portrait, 1200 x 1500; the Instagram 1080 x 1350 is the same drawing at 0.9. */
async function portrait(model: CertificateModel, text: CertificateText, theme: string, palette: Palette, scale: number): Promise<Composition> {
  const u = (value: number) => value * scale;
  const width = u(1200);
  const height = u(1500);
  const centre = u(600);
  const rtl = text.direction === "rtl";
  const type = typeFor(model.language);
  const han = formsFor(model.language, model.displayName, model.message ?? null);
  const canvas = new Canvas();

  frame(canvas, theme, palette, { width, height, inset: u(40), band: u(24), scale }, { cx: centre, cy: u(215), r: u(108), minuteIndex: model.minuteIndex });

  const line = (spec: Pick<ParagraphSpec, "spans" | "typeface" | "size" | "color"> & Partial<ParagraphSpec>): ParagraphSpec => ({
    direction: text.direction, maxWidth: u(1040), width: "fit", han, ...spec,
  });

  await canvas.text(
    "label",
    line({ spans: [{ text: text.label, weight: "bold" }], typeface: type.label.typeface, size: u(19) * type.label.scale, color: palette.accent, tracking: type.label.tracking }),
    { x: centre, baseline: u(368), align: "center" },
  );
  await canvas.text(
    "date",
    line({ spans: [{ text: text.date, weight: "bold" }], typeface: type.date.typeface, size: u(32) * type.date.scale, color: palette.ink, tracking: type.date.tracking }),
    { x: centre, baseline: u(438), align: "center" },
  );
  await canvas.text(
    "time",
    line({ spans: [{ text: text.time, weight: "bold" }], typeface: "mono", size: u(248), direction: "ltr", color: palette.ink, tracking: -0.02 }),
    { x: centre, baseline: u(664), align: "center" },
  );
  await canvas.text("ordinal", line({ spans: [{ text: text.ordinal }], typeface: "mono", size: u(36), color: palette.dim }), { x: centre, baseline: u(742), align: "center" });
  if (text.firstEntry !== null) {
    await firstEntryMark(canvas, { text: text.firstEntry, language: model.language }, palette, { x: centre, baseline: u(808), size: u(18) });
  }

  const bodySize = u(38) * type.body.scale;
  const bodyBaseline = u(892);
  const body = await canvas.text(
    "body",
    {
      spans: text.body.map((span) => (span.name ? { text: span.text, weight: "bold" as const, color: palette.accent } : { text: span.text })),
      typeface: type.body.typeface, size: bodySize, direction: text.direction, color: palette.ink,
      maxWidth: u(rtl ? 940 : 880), align: "center", lineHeight: type.body.lineHeight, han,
    },
    { x: centre, baseline: bodyBaseline, align: "center" },
  );
  const lastBaseline = bodyBaseline + bodySize * type.body.lineHeight * (body.lineCount - 1);
  const stampBaseline = lastBaseline + u(62);
  await canvas.text(
    "stamp",
    line({ spans: [{ text: text.stamp }], typeface: type.body.typeface, size: u(29) * type.body.scale, color: palette.dim }),
    { x: centre, baseline: stampBaseline, align: "center" },
  );
  // The line chosen for the minute, under the stamp: set in the certificate's own quotation
  // marks, centred, and made to fit the room between the stamp and the grid below, which it
  // does by shrinking until it does. Up to 140 characters, in any of the six languages.
  if (model.message !== null && model.message !== undefined) {
    const spec = (size: number): ParagraphSpec => ({
      spans: [{ text: quoteMessage(model.language, model.message ?? "") }],
      typeface: type.body.typeface, size: u(size) * type.body.scale, direction: text.direction, color: palette.ink,
      maxWidth: u(rtl ? 840 : 800), align: "center", lineHeight: type.body.lineHeight, han,
    });
    const top = stampBaseline + u(34);
    const room = u(MESSAGE_BOTTOM) - top;
    let size: number = MESSAGE_SIZES[0];
    for (const candidate of MESSAGE_SIZES) {
      size = candidate;
      if ((await setParagraph(spec(candidate))).height <= room) break;
    }
    const set = await setParagraph(spec(size));
    await canvas.text("message", spec(size), { x: centre, baseline: top + set.baseline, align: "center" });
  }

  // The registry number sits where the reading starts; the day grid across from it.
  const near = rtl ? u(1076) : u(124);
  const align = rtl ? "right" : "left";
  await canvas.text(
    "registry-label",
    line({ spans: [{ text: text.registryLabel, weight: "bold" }], typeface: type.small.typeface, size: u(15) * type.small.scale, color: palette.dim, tracking: type.small.tracking }),
    { x: near, baseline: u(1296), align },
  );
  await canvas.text(
    "registry-number",
    line({ spans: [{ text: text.registryNumber }], typeface: "mono", size: u(30), direction: "ltr", color: palette.ink }),
    { x: near, baseline: u(1342), align },
  );

  const grid = miniGridSvg({ minuteIndex: model.minuteIndex, cell: u(5), gap: u(0.9), line: palette.grid, accent: palette.accent, filled: true });
  canvas.svg("grid", grid.svg, { x: rtl ? u(124) : u(1076) - grid.width, y: u(1350) - grid.height, width: grid.width, height: grid.height });

  await canvas.text(
    "disclosure",
    line({ spans: [{ text: text.disclosure }], typeface: type.small.typeface, size: u(17) * (rtl ? 1.1 : 1), color: palette.dim }),
    { x: centre, baseline: u(1408), align: "center" },
  );

  return { width, height, background: palette.bg, layers: canvas.layers, missingGlyphs: canvas.missingGlyphs };
}

/** The part of a landscape preview WhatsApp keeps when it crops to a centred square. */
export const LANDSCAPE_SAFE_SQUARE = { left: 285, right: 915 } as const;

/** What a side column of the landscape preview can hold, inside the frame. */
const LANDSCAPE_SIDE_COLUMN_WIDTH = 220;

type LandscapeWords = {
  readonly direction: "ltr" | "rtl";
  readonly language: CertificateLanguage;
  readonly label: string;
  readonly date: string;
  readonly time: string;
  readonly ordinal: string;
  readonly disclosure: string;
};

type LandscapeEntry =
  | { readonly kind: "entry"; readonly text: CertificateText; readonly displayName: string | null }
  | { readonly kind: "card"; readonly noEntry: string };

/**
 * Landscape, 1200 x 630, for link previews, in three columns: the emblem where the
 * reading starts; the date, time and name inside the square WhatsApp crops to; the day grid
 * and the registry number across.
 */
async function landscape(
  words: LandscapeWords,
  entry: LandscapeEntry,
  { minuteIndex, theme, palette }: { minuteIndex: number; theme: string; palette: Palette },
): Promise<Composition> {
  const { width, height } = CERTIFICATE_SIZES.og;
  const rtl = words.direction === "rtl";
  const type = typeFor(words.language);
  const han = formsFor(words.language, entry.kind === "entry" ? entry.displayName : null);
  const canvas = new Canvas();
  const centre = 600;
  const emblemColumn = rtl ? 1040 : 160;
  const gridColumn = rtl ? 160 : 1040;
  const safeWidth = LANDSCAPE_SAFE_SQUARE.right - LANDSCAPE_SAFE_SQUARE.left - 30;

  frame(canvas, theme, palette, { width, height, inset: 22, band: 14, scale: 0.6 }, { cx: emblemColumn, cy: 300, r: 96, minuteIndex });

  const line = (spec: Pick<ParagraphSpec, "spans" | "typeface" | "size" | "color"> & Partial<ParagraphSpec>): ParagraphSpec => ({
    direction: words.direction, maxWidth: 2000, width: "fit", han, ...spec,
  });

  await canvas.fitted(
    "label",
    line({ spans: [{ text: words.label, weight: "bold" }], typeface: type.label.typeface, size: 15 * type.label.scale, color: palette.accent, tracking: type.label.tracking }),
    { x: centre, baseline: 92, align: "center" },
    safeWidth,
  );
  await canvas.text(
    "date",
    line({ spans: [{ text: words.date, weight: "bold" }], typeface: type.date.typeface, size: 24 * type.date.scale, color: palette.ink, tracking: type.date.tracking }),
    { x: centre, baseline: 142, align: "center" },
  );
  await canvas.text(
    "time",
    line({ spans: [{ text: words.time, weight: "bold" }], typeface: "mono", size: 176, direction: "ltr", color: palette.ink, tracking: -0.02 }),
    { x: centre, baseline: 330, align: "center" },
  );
  await canvas.text("ordinal", line({ spans: [{ text: words.ordinal }], typeface: "mono", size: 28, color: palette.dim }), { x: centre, baseline: 392, align: "center" });

  const grid = miniGridSvg({ minuteIndex, cell: 3.2, gap: 0.6, line: palette.grid, accent: palette.accent, filled: entry.kind === "entry" });
  canvas.svg("grid", grid.svg, { x: gridColumn - grid.width / 2, y: 214, width: grid.width, height: grid.height });

  if (entry.kind === "card") {
    await canvas.text("no-entry", line({ spans: [{ text: entry.noEntry }], typeface: "sans", size: 32, color: palette.accent }), { x: centre, baseline: 470, align: "center" });
  } else {
    const { text, displayName } = entry;
    if (displayName !== null) {
      await canvas.fitted(
        "name",
        line({ spans: [{ text: displayName, weight: "bold" }], typeface: type.body.typeface, size: 40 * type.body.scale, color: palette.ink }),
        { x: centre, baseline: 468, align: "center" },
        safeWidth,
      );
    }
    if (text.firstEntry !== null) {
      await firstEntryMark(canvas, { text: text.firstEntry, language: words.language }, palette, { x: centre, baseline: 530, size: 14 });
    }
    await canvas.text(
      "registry-label",
      line({ spans: [{ text: text.registryLabel, weight: "bold" }], typeface: type.small.typeface, size: 13 * type.small.scale, color: palette.dim, tracking: type.small.tracking }),
      { x: gridColumn, baseline: 356, align: "center" },
    );
    await canvas.fitted(
      "registry-number",
      line({ spans: [{ text: text.registryNumber }], typeface: "mono", size: 24, direction: "ltr", color: palette.ink }),
      { x: gridColumn, baseline: 392, align: "center" },
      LANDSCAPE_SIDE_COLUMN_WIDTH,
    );
  }

  await canvas.text(
    "disclosure",
    line({ spans: [{ text: words.disclosure }], typeface: type.small.typeface, size: 13 * (rtl ? 1.15 : 1), color: palette.dim }),
    { x: centre, baseline: 574, align: "center" },
  );

  return { width, height, background: palette.bg, layers: canvas.layers, missingGlyphs: canvas.missingGlyphs };
}

/** Lays a certificate out. `theme` draws a design other than the entry's own, for the gallery. */
export async function composeCertificate(
  model: CertificateModel,
  format: CertificateFormat,
  options: { readonly theme?: string } = {},
): Promise<Composition> {
  const theme = options.theme ?? themeFor(model.occasion);
  const palette = themePalette(theme, await loadTokens());
  const text = certificateText(model);
  if (format !== "og") return portrait(model, text, theme, palette, format === "instagram" ? 0.9 : 1);
  return landscape(
    { direction: text.direction, language: model.language, label: text.label, date: text.date, time: text.time, ordinal: text.ordinal, disclosure: text.disclosure },
    { kind: "entry", text, displayName: model.displayName },
    { minuteIndex: model.minuteIndex, theme, palette },
  );
}

/**
 * The buyer's own certificate before they pay: the certificate's own drawing, and over
 * everything the word for preview in its language, faint and laid along the diagonal, so the
 * image can never pass for a certificate. The layers beneath are exactly the certificate's.
 */
export async function composeCertificatePreview(model: CertificateModel, format: CertificateFormat = "portrait"): Promise<Composition> {
  const composition = await composeCertificate(model, format);
  const { width, height } = composition;
  const palette = themePalette(themeFor(model.occasion), await loadTokens());
  const type = typeFor(model.language).label;
  const spec = {
    spans: [{ text: previewMarkWord(model.language), weight: "bold" as const }],
    typeface: type.typeface,
    size: 100,
    direction: model.language === "ar" ? ("rtl" as const) : ("ltr" as const),
    color: palette.accent,
    maxWidth: Number.MAX_SAFE_INTEGER,
    width: "fit" as const,
    tracking: model.language === "ar" ? 0 : 0.18,
    han: formsFor(model.language),
  };
  // Sized to the diagonal it lies along, not to a type size: "معاينة" is half the letters of
  // "PREVIEW", and a mark half as wide is one a crop could step around.
  // Arabic letters stand taller for their width, so the word takes less of the diagonal, and
  // Chinese and Japanese characters, square and heavy, less again.
  const share = model.language === "ar" ? 0.46 : model.language === "zh" || model.language === "ja" ? 0.5 : 0.6;
  const trial = await setParagraph(spec);
  const word = await setParagraph({ ...spec, size: (spec.size * Math.hypot(width, height) * share) / trial.width });
  const placed = word.svg.replace("<svg ", `<svg x="${(width - word.width) / 2}" y="${(height - word.height) / 2}" `);
  const angle = (-Math.atan2(height, width) * 180) / Math.PI;
  const mark = wrap(width, height, `<g opacity="0.22" transform="rotate(${angle} ${width / 2} ${height / 2})">${placed}</g>`);
  return {
    ...composition,
    layers: [...composition.layers, { id: "preview-mark", svg: mark, x: 0, y: 0, width, height }],
    missingGlyphs: composition.missingGlyphs + word.missingGlyphs,
  };
}

/** Lays out the preview card of a minute with no entry, under its date's default occasion. */
export async function composeMinuteCard(model: MinuteCardModel, options: { readonly theme?: string } = {}): Promise<Composition> {
  const occasion = minuteCardOccasion(model.date);
  const theme = options.theme ?? themeFor(occasion);
  const palette = themePalette(theme, await loadTokens());
  const card = minuteCardText(model, occasion);
  return landscape(
    {
      direction: card.direction,
      language: model.language ?? "en",
      label: card.label,
      date: card.date,
      time: card.time,
      ordinal: card.ordinal,
      disclosure: card.disclosure,
    },
    { kind: "card", noEntry: card.noEntry },
    { minuteIndex: model.minuteIndex, theme, palette },
  );
}

/** How light a colour is, 0 to 1, from its hex: which of two a QR code draws its modules in. */
function lightness(hex: string): number {
  const value = /^#([0-9a-f]{6})$/i.exec(hex)?.[1];
  if (value === undefined) throw new Error(`a certificate colour is not #RRGGBB: ${hex}`);
  const [r, g, b] = [0, 2, 4].map((at) => Number.parseInt(value.slice(at, at + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * A QR code of `data` on a tile `size` across: dark modules on the lighter of the design's
 * two colours, whichever that is, since a phone reads dark on light far more surely than
 * the reverse. Error correction M, which survives a crease in a printed card.
 */
export function qrCodeSvg(data: string, size: number, palette: Palette): { svg: string; modules: number } {
  const code = qrcode(0, "M");
  code.addData(data, "Byte");
  code.make();
  const count = code.getModuleCount();
  // The four modules of light round the code that the standard asks for.
  const quiet = 4;
  const cell = size / (count + 2 * quiet);
  const [light, dark] = lightness(palette.bg) >= lightness(palette.ink) ? [palette.bg, palette.ink] : [palette.ink, palette.bg];
  let path = "";
  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (code.isDark(row, col)) path += `M${col + quiet} ${row + quiet}h1v1h-1z`;
    }
  }
  const svg = wrap(
    size,
    size,
    [
      `<rect width="${size}" height="${size}" rx="${cell * 1.5}" fill="${light}"/>`,
      `<path transform="scale(${cell})" fill="${dark}" shape-rendering="crispEdges" d="${path}"/>`,
    ].join(""),
  );
  return { svg, modules: count };
}

/**
 * The gift card, 1200 x 1800, 10 x 15 cm at 300 dots an inch: the certificate's frame
 * and emblem in the occasion's design; who it is for; the minute as the certificate sets it;
 * the line and who it is from, centred in the space between; and at its foot a QR code that
 * opens the entry's page, with the address printed under it for a phone that has no camera.
 */
export async function composeGiftCard(model: GiftCardModel): Promise<Composition> {
  const { width, height } = GIFT_CARD_SIZE;
  const theme = themeFor(model.occasion);
  const palette = themePalette(theme, await loadTokens());
  const text = giftCardText(model);
  const type = typeFor(model.language);
  const han = formsFor(model.language, model.recipient, model.message, model.from);
  const canvas = new Canvas();
  const centre = width / 2;

  const line = (spec: Pick<ParagraphSpec, "spans" | "typeface" | "size" | "color"> & Partial<ParagraphSpec>): ParagraphSpec => ({
    direction: text.direction, maxWidth: 1040, width: "fit", han, ...spec,
  });

  // The line and who it is from, measured first: with neither, the emblem and the minute
  // move down into the space they leave, rather than leave a hole above the QR code.
  const messageSize = 44 * type.body.scale;
  const messageLead = messageSize * type.body.lineHeight;
  const fromSize = 36 * type.body.scale;
  const messageSpec: ParagraphSpec | null =
    text.message === null
      ? null
      : { spans: [{ text: text.message }], typeface: type.body.typeface, size: messageSize, direction: text.direction, color: palette.ink, maxWidth: 900, align: "center", lineHeight: type.body.lineHeight, han };
  const messageLines = messageSpec === null ? 0 : (await setParagraph(messageSpec)).lineCount;
  const drop = messageLines === 0 && text.from === null ? 96 : 0;

  frame(canvas, theme, palette, { width, height, inset: 40, band: 24, scale: 1 }, { cx: centre, cy: 560 + drop, r: 112, minuteIndex: model.minuteIndex });

  await canvas.fitted(
    "label",
    line({ spans: [{ text: text.label, weight: "bold" }], typeface: type.label.typeface, size: 19 * type.label.scale, color: palette.accent, tracking: type.label.tracking }),
    { x: centre, baseline: 152, align: "center" },
    1000,
  );
  await canvas.text(
    "heading",
    line({ spans: [{ text: text.heading }], typeface: type.body.typeface, size: 46 * type.body.scale, color: palette.dim }),
    { x: centre, baseline: 252, align: "center" },
  );
  await canvas.fitted(
    "recipient",
    line({ spans: [{ text: text.recipient, weight: "bold" }], typeface: type.body.typeface, size: 92 * type.body.scale, color: palette.accent }),
    { x: centre, baseline: 368, align: "center" },
    1000,
  );

  await canvas.text(
    "time",
    line({ spans: [{ text: text.time, weight: "bold" }], typeface: "mono", size: 232, direction: "ltr", color: palette.ink, tracking: -0.02 }),
    { x: centre, baseline: 916 + drop, align: "center" },
  );
  await canvas.text(
    "date",
    line({ spans: [{ text: text.date, weight: "bold" }], typeface: type.date.typeface, size: 32 * type.date.scale, color: palette.ink, tracking: type.date.tracking }),
    { x: centre, baseline: 990 + drop, align: "center" },
  );
  await canvas.text("ordinal", line({ spans: [{ text: text.ordinal }], typeface: "mono", size: 30, color: palette.dim }), { x: centre, baseline: 1048 + drop, align: "center" });

  // The line and who it is from, as one block centred between the minute and the QR code.
  const gap = messageLines > 0 && text.from !== null ? 76 : 0;
  const blockHeight = (messageLines > 0 ? messageSize + messageLead * (messageLines - 1) : 0) + gap + (text.from !== null ? fromSize : 0);
  const top = 1104 + (1318 - 1104 - blockHeight) / 2;
  if (messageSpec !== null) {
    await canvas.text("message", messageSpec, { x: centre, baseline: top + messageSize, align: "center" });
  }
  if (text.from !== null) {
    await canvas.fitted(
      "from",
      line({ spans: [{ text: text.from }], typeface: type.body.typeface, size: fromSize, color: palette.dim }),
      { x: centre, baseline: top + blockHeight, align: "center" },
      1000,
    );
  }

  const qrSize = 264;
  const qr = qrCodeSvg(model.entryUrl, qrSize, palette);
  canvas.svg("qr", qr.svg, { x: centre - qrSize / 2, y: 1360, width: qrSize, height: qrSize });
  await canvas.fitted(
    "address",
    line({ spans: [{ text: text.address }], typeface: "mono", size: 24, direction: "ltr", color: palette.dim }),
    { x: centre, baseline: 1668, align: "center" },
    1000,
  );
  await canvas.text(
    "registry",
    line({ spans: [{ text: text.registry, weight: "bold" }], typeface: type.small.typeface, size: 17 * type.small.scale, color: palette.dim, tracking: type.small.tracking }),
    { x: centre, baseline: 1708, align: "center" },
  );

  return { width, height, background: palette.bg, layers: canvas.layers, missingGlyphs: canvas.missingGlyphs };
}

export async function toPng(composition: Composition): Promise<ArrayBuffer> {
  const { width, height, background, layers } = composition;
  const response = new ImageResponse(
    (
      <div style={{ display: "flex", position: "relative", width, height, background }}>
        {layers.map((layer) => (
          // eslint-disable-next-line @next/next/no-img-element -- next/og draws plain img elements
          <img key={layer.id} src={svgDataUri(layer.svg)} width={layer.width} height={layer.height} style={{ position: "absolute", left: layer.x, top: layer.y }} alt="" />
        ))}
      </div>
    ),
    { width, height },
  );
  return response.arrayBuffer();
}

export async function renderCertificate(
  model: CertificateModel,
  format: CertificateFormat,
  options: { readonly theme?: string } = {},
): Promise<ArrayBuffer> {
  return toPng(await composeCertificate(model, format, options));
}

export async function renderCertificatePreview(model: CertificateModel, format: CertificateFormat = "portrait"): Promise<ArrayBuffer> {
  return toPng(await composeCertificatePreview(model, format));
}

export async function renderGiftCard(model: GiftCardModel): Promise<ArrayBuffer> {
  return toPng(await composeGiftCard(model));
}

export async function renderMinuteCard(model: MinuteCardModel, options: { readonly theme?: string } = {}): Promise<ArrayBuffer> {
  return toPng(await composeMinuteCard(model, options));
}
