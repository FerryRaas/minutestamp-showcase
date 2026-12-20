import { alongBand, hatch, idSequence, medallion, pathOf, rotate, round, sparkle, starPoints } from "@/lib/certificate/themes/engrave";
import type { ThemeDrawing } from "@/lib/certificate/themes/types";

// A birth: a baby's feeding bottle, tilted, half full of milk, with a
// graduated scale on the glass, under a star; a band of small glints along a dotted line.

/** The bottle leans this far clockwise about its middle. */
const TILT = 14;

export const birth: ThemeDrawing = {
  band: (frame) => {
    const { width, height, inset, band, palette } = frame;
    const f = band / 24;
    const middle = inset + band / 2;
    return [
      alongBand(frame, 34 * f, (x, y) => sparkle(x, y, band * 0.34, palette.accent)),
      `<rect x="${middle}" y="${middle}" width="${width - 2 * middle}" height="${height - 2 * middle}" fill="none" stroke="${palette.faint}" stroke-width="${round(0.8 * f)}" stroke-dasharray="${round(2 * f)} ${round(6 * f)}"/>`,
    ].join("");
  },

  emblem: ({ cx, cy, r, palette }) => {
    const k = r / 108;
    const ids = idSequence("birth-");
    const { accent, ink, bg } = palette;
    const box = { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r };
    const stroke = (color: string, width: number) =>
      `stroke="${color}" stroke-width="${round(width * k)}" stroke-linecap="round" stroke-linejoin="round" fill="none"`;

    // Bottle coordinates, in medallion units: upright, x across, y down, from the bottle's
    // middle, which sits at (-6, 6) from the medallion's centre and leans by TILT.
    const pivot: [number, number] = [cx - 6 * k, cy + 6 * k];
    const size = 1.08 * k;
    const at = (x: number, y: number) => rotate([pivot[0] + x * size, pivot[1] + y * size], pivot, TILT);
    const b = (x: number, y: number) => at(x, y).map(round).join(" ");

    const teat = `M${b(-14, -30)}C${b(-13, -35)} ${b(-5, -35)} ${b(-4.5, -40)}C${b(-4.2, -43)} ${b(-7.5, -45)} ${b(-7, -50)}C${b(-6.5, -55)} ${b(-3, -57)} ${b(0, -57)}C${b(3, -57)} ${b(6.5, -55)} ${b(7, -50)}C${b(7.5, -45)} ${b(4.2, -43)} ${b(4.5, -40)}C${b(5, -35)} ${b(13, -35)} ${b(14, -30)}Z`;
    const collar = `M${b(-17, -31)}L${b(17, -31)}Q${b(19, -31)} ${b(19, -29)}L${b(19, -19)}Q${b(19, -17)} ${b(17, -17)}L${b(-17, -17)}Q${b(-19, -17)} ${b(-19, -19)}L${b(-19, -29)}Q${b(-19, -31)} ${b(-17, -31)}Z`;
    const body = `M${b(-18, -17)}L${b(18, -17)}C${b(21, -15)} ${b(22, -11)} ${b(22, -7)}L${b(22, 6)}C${b(22, 12)} ${b(17, 14)} ${b(17, 18)}C${b(17, 22)} ${b(22, 24)} ${b(22, 30)}L${b(22, 50)}C${b(22, 54)} ${b(19, 56)} ${b(15, 56)}L${b(-15, 56)}C${b(-19, 56)} ${b(-22, 54)} ${b(-22, 50)}L${b(-22, 30)}C${b(-22, 24)} ${b(-17, 22)} ${b(-17, 18)}C${b(-17, 14)} ${b(-22, 12)} ${b(-22, 6)}L${b(-22, -7)}C${b(-22, -11)} ${b(-21, -15)} ${b(-18, -17)}Z`;

    // The milk keeps level however the bottle leans: its surface is horizontal on the page.
    const level = cy + 6 * k;
    const milk = `M${round(cx - r)} ${round(level)}L${round(cx + r)} ${round(level)}L${round(cx + r)} ${round(cy + r)}L${round(cx - r)} ${round(cy + r)}Z`;
    const bubbles = [[-8, 9, 1.6], [-2, 5, 1], [5, 11, 1.2], [-8, 40, 1.4], [2, 46, 1]]
      .map(([x, y, radius]) => {
        const [px, py] = at(x, y);
        return `<circle cx="${round(px)}" cy="${round(py)}" r="${round(radius * size)}" fill="${bg}" stroke="${accent}" stroke-width="${round(0.5 * k)}"/>`;
      })
      .join("");

    // The scale printed on the glass, and the glint of light down its left side.
    const scale = [-10, -5, 0, 5, 28, 33, 38, 43, 48]
      .map((y, i) => `M${b(i % 2 === 0 ? 7 : 11, y)}L${b(16, y)}`)
      .join("");
    const glint = `M${b(-15, -9)}L${b(-15, 6)}M${b(-15, 27)}L${b(-15, 49)}`;
    const knurl = [-15, -12, -9, -6, -3, 0, 3, 6, 9, 12, 15].map((x) => `M${b(x, -28)}L${b(x, -20)}`).join("");
    const teatRidges = `M${b(-9.5, -33)}Q${b(0, -31)} ${b(9.5, -33)}M${b(-3.2, -48)}Q${b(-4, -44)} ${b(-2.6, -41)}`;

    const bodyClip = ids();
    return [
      medallion(cx, cy, r, accent, palette.faint),

      `<path d="${body}" fill="${bg}"/>`,
      `<clipPath id="${bodyClip}"><path d="${body}"/></clipPath>`,
      `<g clip-path="url(#${bodyClip})">`,
      hatch(ids, milk, { box, color: accent, angle: 0, spacing: 2.2 * k, width: 0.7 * k }),
      `<path d="M${round(cx - r)} ${round(level)}L${round(cx + r)} ${round(level)}" ${stroke(ink, 1)}/>`,
      bubbles,
      `<path d="${glint}" ${stroke(bg, 3.4)}/>`,
      `</g>`,
      `<path d="${glint}" ${stroke(accent, 0.6)} stroke-dasharray="${round(1 * k)} ${round(2.5 * k)}"/>`,
      `<path d="${scale}" ${stroke(ink, 1)}/>`,
      `<path d="${body}" ${stroke(ink, 1.6)}/>`,

      `<path d="${teat}" fill="${bg}"/>`,
      hatch(ids, teat, { box, color: accent, angle: 60 + TILT, spacing: 2.4 * k, width: 0.6 * k }),
      `<path d="${teatRidges}" ${stroke(ink, 0.8)}/>`,
      `<path d="${teat}" ${stroke(ink, 1.4)}/>`,

      `<path d="${collar}" fill="${bg}"/>`,
      `<path d="${knurl}" ${stroke(accent, 0.8)}/>`,
      `<path d="M${b(-19, -27)}L${b(19, -27)}M${b(-19, -21)}L${b(19, -21)}" ${stroke(ink, 0.8)}/>`,
      `<path d="${collar}" ${stroke(ink, 1.5)}/>`,

      hatch(ids, pathOf(starPoints(cx - 40 * k, cy - 38 * k, 13 * k, 5.4 * k, 5)), { box, color: ink, angle: -45, spacing: 2.6 * k, width: 0.7 * k, outline: 1.2 * k }),
      sparkle(cx + 34 * k, cy - 46 * k, 5 * k, ink),
      sparkle(cx + 50 * k, cy - 14 * k, 3.5 * k, accent),
      sparkle(cx - 54 * k, cy + 2 * k, 3.5 * k, accent),
      sparkle(cx + 40 * k, cy + 32 * k, 3 * k, accent),
    ].join("");
  },
};
