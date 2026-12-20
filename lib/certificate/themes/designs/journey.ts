import { hatch, idSequence, medallion, pathOf, rotate, round, sparkle, type Point } from "@/lib/certificate/themes/engrave";
import type { ThemeDrawing } from "@/lib/certificate/themes/types";

// A journey: an aeroplane climbing over snow-capped mountains and clouds,
// its contrail behind it; a band like the neatline of a chart, a hairline with alternating
// bars and fine ticks.

/** An airliner seen from above, nose along +x, in medallion units. */
const PLANE_HALF: readonly Point[] = [
  [31, 0], [30, -1.8], [27.5, -2.8], [8, -3.2], [-4, -26], [-9.5, -26], [-3, -3.2],
  [-21, -3], [-27, -11], [-30.5, -11], [-28, -2.4], [-32, -0.8],
];

export const journey: ThemeDrawing = {
  band: ({ width, height, inset, band, palette }) => {
    const f = band / 24;
    const middle = inset + band / 2;
    const segment = 18 * f;
    const bar = 2 * f;
    const parts: string[] = [
      `<rect x="${round(middle)}" y="${round(middle)}" width="${round(width - 2 * middle)}" height="${round(height - 2 * middle)}" fill="none" stroke="${palette.accent}" stroke-width="${round(0.8 * f)}" stroke-opacity="0.8"/>`,
    ];
    const runs = [
      { from: inset + band, to: width - inset - band, horizontal: true },
      { from: inset + band, to: height - inset - band, horizontal: false },
    ];
    for (const { from, to, horizontal } of runs) {
      let i = 0;
      for (let at = from; at < to; at += segment, i += 1) {
        const tick = (i % 4 === 0 ? 7 : 4) * f;
        for (const end of [middle, (horizontal ? height : width) - middle]) {
          if (horizontal) {
            if (i % 2 === 0) parts.push(`<rect x="${round(at)}" y="${round(end - bar)}" width="${round(segment)}" height="${round(2 * bar)}" fill="${palette.accent}" fill-opacity="0.7"/>`);
            parts.push(`<path d="M${round(at)} ${round(end - tick)}L${round(at)} ${round(end + tick)}" stroke="${palette.accent}" stroke-width="${round(0.7 * f)}" stroke-opacity="0.8"/>`);
          } else {
            if (i % 2 === 0) parts.push(`<rect x="${round(end - bar)}" y="${round(at)}" width="${round(2 * bar)}" height="${round(segment)}" fill="${palette.accent}" fill-opacity="0.7"/>`);
            parts.push(`<path d="M${round(end - tick)} ${round(at)}L${round(end + tick)} ${round(at)}" stroke="${palette.accent}" stroke-width="${round(0.7 * f)}" stroke-opacity="0.8"/>`);
          }
        }
      }
    }
    return parts.join("");
  },

  emblem: ({ cx, cy, r, palette }) => {
    const k = r / 108;
    const ids = idSequence("journey-");
    const { accent, ink, bg, faint } = palette;
    const box = { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r };
    const at = (x: number, y: number): Point => [cx + x * k, cy + y * k];
    const line = (color: string, width: number) => `stroke="${color}" stroke-width="${round(width * k)}" stroke-linecap="round" stroke-linejoin="round" fill="none"`;
    const parts: string[] = [medallion(cx, cy, r, accent, faint)];

    // Mountains: a far peak behind, a near peak in front, each lit from the left.
    const mountain = (base: [number, number], peak: [number, number], snow: [number, number][]) => {
      const outline = pathOf([at(base[0], 50), at(peak[0], peak[1]), at(base[1], 50)]);
      const shade = pathOf([at(peak[0], peak[1]), at(base[1], 50), at((peak[0] + base[1]) / 2 - 6, 50), at(peak[0] + 4, peak[1] + 26)]);
      return [
        `<path d="${outline}" fill="${bg}"/>`,
        hatch(ids, outline, { box, color: accent, angle: 70, spacing: 4.4 * k, width: 0.6 * k }),
        hatch(ids, shade, { box, color: accent, angle: -35, spacing: 2 * k, width: 0.7 * k }),
        `<path d="${pathOf(snow.map(([x, y]) => at(x, y)))}" fill="${bg}"/>`,
        `<path d="${pathOf(snow.map(([x, y]) => at(x, y)))}" ${line(ink, 0.9)}/>`,
        `<path d="${outline}" ${line(ink, 1.4)}/>`,
      ].join("");
    };
    parts.push(
      mountain([6, 64], [38, 8], [[38, 8], [31, 17], [35, 15], [38, 19], [41, 15], [45, 17]]),
      mountain([-62, 34], [-14, -8], [[-14, -8], [-24, 5], [-19, 3], [-14, 8], [-10, 3], [-5, 6]]),
    );
    parts.push(`<path d="M${at(-66, 50).map(round).join(" ")}L${at(66, 50).map(round).join(" ")}" ${line(accent, 1)}/>`);

    // Clouds: overlapping puffs on a flat underside, outlined only where they meet the sky.
    const cloud = (puffs: [number, number, number][], baseY: number, from: number, to: number) => {
      const outlined = puffs.map(([x, y, radius]) => `<circle cx="${round(cx + x * k)}" cy="${round(cy + y * k)}" r="${round(radius * k)}" fill="${bg}" stroke="${ink}" stroke-width="${round(1.3 * k)}"/>`);
      const covers = puffs.map(([x, y, radius]) => `<circle cx="${round(cx + x * k)}" cy="${round(cy + y * k)}" r="${round((radius - 0.9) * k)}" fill="${bg}"/>`);
      const base = `<rect x="${round(cx + from * k)}" y="${round(cy + (baseY - 6) * k)}" width="${round((to - from) * k)}" height="${round(6 * k)}" fill="${bg}"/>`;
      const underside = `<path d="M${at(from + 2, baseY).map(round).join(" ")}L${at(to - 2, baseY).map(round).join(" ")}" ${line(ink, 1.3)}/>`;
      return [...outlined, ...covers, base, underside].join("");
    };
    parts.push(
      cloud([[-50, 26, 6], [-40, 20, 9], [-28, 23, 7], [-20, 27, 5]], 32, -56, -15),
      cloud([[20, 30, 5], [29, 24, 8], [40, 27, 6], [47, 31, 4]], 35, 15, 51),
    );

    // The contrail, and the aeroplane climbing away to the right.
    const [px, py] = at(-4, -34);
    const heading = -24;
    const trail = [at(-66, -2), at(-40, -16), at(-22, -26)];
    parts.push(
      `<path d="M${trail[0].map(round).join(" ")}Q${trail[1].map(round).join(" ")} ${trail[2].map(round).join(" ")}" ${line(ink, 1)} stroke-dasharray="${round(3 * k)} ${round(3 * k)}"/>`,
      `<path d="M${at(-64, 3).map(round).join(" ")}Q${at(-38, -11).map(round).join(" ")} ${at(-21, -21).map(round).join(" ")}" ${line(faint, 1)} stroke-dasharray="${round(2 * k)} ${round(4 * k)}"/>`,
    );
    const half = PLANE_HALF.map(([x, y]) => rotate([px + x * k, py + y * k], [px, py], heading));
    const other = [...PLANE_HALF].reverse().map(([x, y]) => rotate([px + x * k, py - y * k], [px, py], heading));
    const plane = pathOf([...half, ...other]);
    parts.push(
      `<path d="${plane}" fill="${bg}"/>`,
      hatch(ids, plane, { box, color: accent, angle: heading, spacing: 1.8 * k, width: 0.7 * k }),
      `<path d="${plane}" ${line(ink, 1.1)}/>`,
      sparkle(cx + 44 * k, cy - 44 * k, 4.5 * k, ink),
      sparkle(cx + 20 * k, cy - 60 * k, 3 * k, accent),
      sparkle(cx - 46 * k, cy - 46 * k, 3 * k, accent),
    );
    return parts.join("");
  },
};
