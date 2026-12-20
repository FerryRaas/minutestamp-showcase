import { CERTIFICATE_SIZES } from "@/lib/certificate/model";
import { Canvas, type Composition } from "@/lib/certificate/render";
import type { HanForms } from "@/lib/certificate/text/han";
import { setParagraph, type ParagraphSpec, type Span } from "@/lib/certificate/text/layout";
import type { Typeface } from "@/lib/certificate/text/typefaces";
import { brandMarkSvg } from "@/lib/share/icon";
import type { SharePalette } from "@/lib/share/palette";

// What the link previews share: one layout, a day's grid under the
// brand, a title and a line of detail, since the brand spec makes the grid the share image.
// Every word sits inside the centred square WhatsApp crops a preview to, as on the
// certificate's own preview; the grid runs across the card beneath them.

/** The size every link preview is published at, the certificate's own preview's. */
export const SHARE_CARD_SIZE = CERTIFICATE_SIZES.og;

/** The centred square of the card, which a chat that crops to a square still shows. */
export const SHARE_SAFE_SQUARE = {
  left: (SHARE_CARD_SIZE.width - SHARE_CARD_SIZE.height) / 2,
  right: (SHARE_CARD_SIZE.width + SHARE_CARD_SIZE.height) / 2,
} as const;

const MARGIN = 64;
const BOTTOM = 48;
const GAP = 3;
const LABEL_COLUMN = 40;
const HOUR_LABELS = [0, 6, 12, 18];
const MARK_SIZE = 26;
const BRAND_BASELINE = 62;
const TITLE_BASELINE = 118;
const DETAIL_BASELINE = 154;
/** Arabic letters reach further below the line than Latin ones, so the line under an Arabic title sits lower. */
const ARABIC_DETAIL_DROP = 8;
/** Words stay this far inside the safe square. */
const SAFE_INSET = 15;

const round = (value: number) => Math.round(value * 100) / 100;

/**
 * A day as 24 rows of 60 cells, drawn as the grid page draws it: open minutes dim, claimed
 * ones lit, pending ones ringed. `marked` rings one lit minute a step further out; `inset` is
 * how far the cells sit inside the drawing's edge, which leaves the mark room on any minute.
 */
export function dayGridSvg({
  pitch,
  gap,
  palette,
  claimed,
  pending = [],
  marked = null,
  mirrored = false,
}: {
  pitch: number;
  gap: number;
  palette: SharePalette;
  claimed: readonly number[];
  pending?: readonly number[];
  marked?: number | null;
  /** Minute 00 on the right, as an Arabic page draws the grid. */
  mirrored?: boolean;
}): { svg: string; width: number; height: number; inset: number } {
  const cell = round(pitch - gap);
  const radius = round(cell * 0.18);
  const width = round(60 * pitch - gap);
  const height = round(24 * pitch - gap);
  const column = (minute: number) => (mirrored ? 59 - (minute % 60) : minute % 60);
  const at = (minute: number) => ({ x: round(column(minute) * pitch), y: round(Math.floor(minute / 60) * pitch) });

  const lit = claimed.map((minute) => {
    const { x, y } = at(minute);
    return `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="${radius}" fill="${palette.accent}"/>`;
  });
  const rings = pending.map((minute) => {
    const { x, y } = at(minute);
    return `<rect x="${round(x + 0.75)}" y="${round(y + 0.75)}" width="${round(cell - 1.5)}" height="${round(cell - 1.5)}" rx="${radius}" fill="none" stroke="${palette.accent}" stroke-opacity="0.8" stroke-width="1.5"/>`;
  });
  const out = gap + 1.5;
  const mark =
    marked === null
      ? []
      : [
          `<rect x="${round(at(marked).x - out)}" y="${round(at(marked).y - out)}" width="${round(cell + 2 * out)}" height="${round(cell + 2 * out)}" rx="${round(radius + out)}" fill="none" stroke="${palette.accent}" stroke-width="1.5"/>`,
        ];

  const inset = marked === null ? 0 : round(out + 1.5);
  const outerWidth = round(width + 2 * inset);
  const outerHeight = round(height + 2 * inset);
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${outerWidth}" height="${outerHeight}" viewBox="${-inset} ${-inset} ${outerWidth} ${outerHeight}">`,
    `<defs><pattern id="open" width="${round(pitch)}" height="${round(pitch)}" patternUnits="userSpaceOnUse">`,
    `<rect width="${cell}" height="${cell}" rx="${radius}" fill="${palette.cell}"/>`,
    `</pattern></defs>`,
    `<rect width="${width}" height="${height}" fill="url(#open)"/>`,
    ...lit,
    ...rings,
    ...mark,
    `</svg>`,
  ].join("");
  return { svg, width: outerWidth, height: outerHeight, inset };
}

export type GridCard = {
  /** The date, or the site's headline. */
  readonly title: string;
  /** One line under the title, in spans that may each take their own colour. */
  readonly detail: readonly Span[] | null;
  readonly detailTypeface?: Typeface;
  /** The detail line's direction: left to right for the notation, the title's for words. */
  readonly detailDirection?: "ltr" | "rtl";
  readonly claimed: readonly number[];
  readonly pending?: readonly number[];
  readonly marked?: number | null;
  /** The title's direction; an Arabic card mirrors its grid too, as its page does. */
  readonly direction?: "ltr" | "rtl";
  /** A Chinese or a Japanese card's forms, its title never letter-spaced. */
  readonly han?: HanForms;
};

export async function composeGridCard(card: GridCard, palette: SharePalette): Promise<Composition> {
  const { width, height } = SHARE_CARD_SIZE;
  const canvas = new Canvas();
  const centre = width / 2;
  const safeWidth = SHARE_SAFE_SQUARE.right - SHARE_SAFE_SQUARE.left - 2 * SAFE_INSET;
  const single = { direction: "ltr" as const, maxWidth: width, width: "fit" as const, lineHeight: 1.1 };
  const rtl = card.direction === "rtl";

  // The stamp mark and the name, as the header shows them, centred as one.
  const name: ParagraphSpec = { ...single, spans: [{ text: "MinuteStamp", weight: "bold" }], typeface: "sans", size: 20, color: palette.text };
  const nameWidth = (await setParagraph(name)).width;
  const brandLeft = centre - (MARK_SIZE + 10 + nameWidth) / 2;
  canvas.svg("brand-mark", brandMarkSvg({ size: MARK_SIZE, palette, shape: "rounded" }), {
    x: brandLeft,
    y: BRAND_BASELINE - 20,
    width: MARK_SIZE,
    height: MARK_SIZE,
  });
  await canvas.text("brand", name, { x: brandLeft + MARK_SIZE + 10, baseline: BRAND_BASELINE, align: "left" });

  await canvas.fitted(
    "title",
    {
      ...single,
      direction: rtl ? "rtl" : "ltr",
      spans: [{ text: card.title, weight: "bold" }],
      typeface: "sans",
      size: 46,
      color: palette.text,
      tracking: card.han === undefined ? -0.01 : 0,
      han: card.han,
    },
    { x: centre, baseline: TITLE_BASELINE, align: "center" },
    safeWidth,
  );
  if (card.detail !== null) {
    await canvas.fitted(
      "detail",
      { ...single, direction: card.detailDirection ?? "ltr", spans: card.detail, typeface: card.detailTypeface ?? "sans", size: 22, color: palette.dim, han: card.han },
      { x: centre, baseline: DETAIL_BASELINE + (rtl ? ARABIC_DETAIL_DROP : 0), align: "center" },
      safeWidth,
    );
  }

  // The grid sits centred under the words, a column of hour labels before it and the same
  // space after it, on the bottom margin; placed by its cells, not its drawing, so a mark
  // never moves it. An Arabic card reads from the right: the labels, and minute 00, there.
  const gridLeft = MARGIN + LABEL_COLUMN;
  const pitch = (width - 2 * gridLeft + GAP) / 60;
  const grid = dayGridSvg({ pitch, gap: GAP, palette, claimed: card.claimed, pending: card.pending, marked: card.marked, mirrored: rtl });
  const gridTop = height - BOTTOM - (grid.height - 2 * grid.inset);
  canvas.svg("grid", grid.svg, { x: gridLeft - grid.inset, y: gridTop - grid.inset, width: grid.width, height: grid.height });
  for (const hour of HOUR_LABELS) {
    await canvas.text(
      `hour-${hour}`,
      { ...single, spans: [{ text: String(hour).padStart(2, "0") }], typeface: "mono", size: 15, color: palette.faint },
      rtl
        ? { x: width - gridLeft + 12, baseline: gridTop + hour * pitch + (pitch - GAP) / 2 + 5, align: "left" }
        : { x: gridLeft - 12, baseline: gridTop + hour * pitch + (pitch - GAP) / 2 + 5, align: "right" },
    );
  }

  return { width, height, background: palette.bg, layers: canvas.layers, missingGlyphs: canvas.missingGlyphs };
}
