import { alongBand, ellipsePoints, hatch, idSequence, limbPoints, medallion, pathOf, round, sparkle, type Point } from "@/lib/certificate/themes/engrave";
import type { ThemeDrawing } from "@/lib/certificate/themes/types";

// A graduation: a mortarboard seen from above and aside, its tassel
// hanging from the button, over a diploma rolled and tied; a band of small mortarboards.

export const graduation: ThemeDrawing = {
  band: (frame) => {
    const { band, palette } = frame;
    const f = band / 24;
    return alongBand(frame, 26 * f, (x, y) => {
      const board = pathOf([[x, y - 3.4 * f], [x + 7 * f, y], [x, y + 3.4 * f], [x - 7 * f, y]]);
      return `<path d="${board}" fill="${palette.accent}"/><path d="M${round(x)} ${round(y)}L${round(x + 5 * f)} ${round(y + 0.6 * f)}L${round(x + 5 * f)} ${round(y + 5.5 * f)}" stroke="${palette.accent}" stroke-width="${round(0.8 * f)}" fill="none"/>`;
    });
  },

  emblem: ({ cx, cy, r, palette }) => {
    const k = r / 108;
    const ids = idSequence("graduation-");
    const { accent, ink, bg } = palette;
    const box = { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r };
    const u = (x: number, y: number): Point => [cx + x * k, cy + y * k];
    const xy = (x: number, y: number) => u(x, y).map(round).join(" ");
    const stroke = (color: string, width: number) => `stroke="${color}" stroke-width="${round(width * k)}" stroke-linecap="round" stroke-linejoin="round" fill="none"`;

    // The cap beneath the board, then the board with its thickness showing on the near edges.
    const skull = `M${xy(-30, -22)}C${xy(-31, -6)} ${xy(-30, 6)} ${xy(-26, 10)}Q${xy(0, 20)} ${xy(26, 10)}C${xy(30, 6)} ${xy(31, -6)} ${xy(30, -22)}Z`;
    const board = pathOf([u(0, -56), u(56, -34), u(0, -12), u(-56, -34)]);
    const edge = pathOf([u(-56, -34), u(0, -12), u(56, -34), u(56, -30), u(0, -8), u(-56, -30)]);

    // The tassel: its cord from the button over the board's edge, then the hanging fringe.
    const cord = `M${xy(0, -34)}Q${xy(24, -36)} ${xy(44, -28)}L${xy(44, 4)}`;
    const fringe = pathOf(limbPoints([[44, 4, 3.4], [44, 10, 4.6], [44, 22, 7.5]].map(([x, y, w]) => [cx + x * k, cy + y * k, w * k] as const)));

    // The diploma: a rolled sheet lying aslant, with a ribbon round its middle.
    const roll = pathOf(limbPoints([[-46, 50, 11], [46, 36, 11]].map(([x, y, w]) => [cx + x * k, cy + y * k, w * k] as const)));
    const ends = [pathOf(ellipsePoints(cx - 46 * k, cy + 50 * k, 2.8 * k, 5.5 * k, -9, 32)), pathOf(ellipsePoints(cx + 46 * k, cy + 36 * k, 2.8 * k, 5.5 * k, -9, 32))];
    const scroll = `M${xy(-46, 50)}m${round(-1 * k)} ${round(-3 * k)}a${round(1.6 * k)} ${round(3 * k)} -9 1 0 ${round(1.6 * k)} ${round(5 * k)}`;
    const ribbon = pathOf(limbPoints([[2, 37, 5.5], [-1, 56, 5.5]].map(([x, y, w]) => [cx + x * k, cy + y * k, w * k] as const)));
    const tails = `M${xy(0, 49)}l${round(-6 * k)} ${round(14 * k)}M${xy(0, 49)}l${round(7 * k)} ${round(13 * k)}`;

    return [
      medallion(cx, cy, r, accent, palette.faint),
      `<path d="${roll}" fill="${bg}"/>`,
      hatch(ids, roll, { box, color: ink, angle: -9, spacing: 3 * k, width: 0.45 * k, outline: 1.2 * k }),
      ...ends.map((end) => `<path d="${end}" fill="${bg}" stroke="${ink}" stroke-width="${round(1 * k)}"/>`),
      `<path d="${scroll}" ${stroke(ink, 0.7)}/>`,
      `<path d="${tails}" ${stroke(accent, 2.2)}/>`,
      `<path d="${ribbon}" fill="${accent}" stroke="${ink}" stroke-width="${round(0.8 * k)}"/>`,
      `<path d="${skull}" fill="${bg}"/>`,
      hatch(ids, skull, { box, color: ink, angle: 90, spacing: 1.8 * k, width: 0.6 * k, outline: 1.3 * k }),
      `<path d="${edge}" fill="${ink}"/>`,
      `<path d="${board}" fill="${bg}"/>`,
      hatch(ids, board, { box, color: ink, angle: 21, spacing: 2 * k, width: 0.6 * k }),
      `<path d="${board}" ${stroke(ink, 1.4)}/>`,
      `<path d="${cord}" ${stroke(accent, 1.6)}/>`,
      `<path d="${fringe}" fill="${bg}"/>`,
      hatch(ids, fringe, { box, color: accent, angle: 90, spacing: 1.2 * k, width: 0.7 * k, outline: 1 * k }),
      `<circle cx="${round(cx)}" cy="${round(cy - 34 * k)}" r="${round(3 * k)}" fill="${accent}" stroke="${ink}" stroke-width="${round(0.9 * k)}"/>`,
      sparkle(cx - 50 * k, cy - 8 * k, 4.5 * k, accent),
      sparkle(cx + 60 * k, cy + 6 * k, 3.5 * k, ink),
    ].join("");
  },
};
