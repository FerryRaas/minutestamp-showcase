import { MINUTES_PER_DAY } from "@/lib/pricing/minute";

import { hatch, idSequence, pathOf, polar, ring, round, sectorPath, ticks } from "@/lib/certificate/themes/engrave";
import type { ThemeDrawing } from "@/lib/certificate/themes/types";

// The classic certificate, for a date with no occasion: the
// guilloche band of M2, and a 24-hour dial with 00 at the top and one hand at the claimed
// minute's place among the day's 1440. No numerals, as on a railway clock.

/** Where the hand points, in degrees clockwise from 00 at the top. */
export function handAngle(minuteIndex: number): number {
  return (360 * minuteIndex) / MINUTES_PER_DAY;
}

/** Interlaced sine waves along one straight run of the band. */
function waves(from: readonly [number, number], to: readonly [number, number], amplitude: number, wavelength: number, strands: number): string[] {
  const [x0, y0] = from;
  const [x1, y1] = to;
  const length = Math.hypot(x1 - x0, y1 - y0);
  const [ux, uy] = [(x1 - x0) / length, (y1 - y0) / length];
  const [nx, ny] = [-uy, ux];
  const steps = Math.ceil(length / 2);
  return Array.from({ length: strands }, (_, strand) => {
    const phase = (2 * Math.PI * strand) / strands;
    const points = Array.from({ length: steps + 1 }, (_, step): [number, number] => {
      const along = (length * step) / steps;
      const offset = amplitude * Math.sin((2 * Math.PI * along) / wavelength + phase);
      return [x0 + ux * along + nx * offset, y0 + uy * along + ny * offset];
    });
    return pathOf(points, false);
  });
}

export const classicTheme: ThemeDrawing = {
  band: ({ width, height, inset, band, palette, scale }) => {
    const middle = inset + band / 2;
    const amplitude = band / 2 - 2 * scale;
    const wavelength = band * 1.6;
    const runs = [
      ...waves([middle, middle], [width - middle, middle], amplitude, wavelength, 4),
      ...waves([middle, height - middle], [width - middle, height - middle], amplitude, wavelength, 4),
      ...waves([middle, middle], [middle, height - middle], amplitude, wavelength, 4),
      ...waves([width - middle, middle], [width - middle, height - middle], amplitude, wavelength, 4),
    ];
    return `<g fill="none" stroke="${palette.accent}" stroke-width="${round(0.8 * scale)}" stroke-opacity="0.55">${runs.map((d) => `<path d="${d}"/>`).join("")}</g>`;
  },

  emblem: ({ cx, cy, r, palette, minuteIndex }) => {
    const k = r / 108;
    const ids = idSequence("classic-dial-");
    const angle = handAngle(minuteIndex);
    const box = { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r };

    const quarterTicks = [0, 90, 180, 270]
      .map((degrees) => {
        const [x1, y1] = polar(cx, cy, r - 7 * k, degrees);
        const [x2, y2] = polar(cx, cy, r - 26 * k, degrees);
        return `M${round(x1)} ${round(y1)}L${round(x2)} ${round(y2)}`;
      })
      .join("");

    // The day so far: a hatched arc from 00 to the hand.
    const dayArc = sectorPath(cx, cy, r - 50 * k, r - 38 * k, 0, angle);

    // The hand: a lozenge blade with a ringed counterweight, engraved in outline and hatch.
    const [along, across] = [polar(0, 0, 1, angle), polar(0, 0, 1, angle + 90)];
    const at = (forward: number, side: number): readonly [number, number] => [
      cx + along[0] * forward * k + across[0] * side * k,
      cy + along[1] * forward * k + across[1] * side * k,
    ];
    const reach = r / k - 30;
    const hand = pathOf([at(reach, 0), at(20, 5), at(0, 3.2), at(-14, 2.4), at(-26, 0), at(-14, -2.4), at(0, -3.2), at(20, -5)]);
    const weight = at(-17, 0);

    const zeroMark = pathOf([polar(cx, cy, r - 29 * k, 0), polar(cx, cy, r - 37 * k, -4), polar(cx, cy, r - 37 * k, 4)]);

    return [
      ring(cx, cy, r, palette.accent, 2.2 * k),
      ring(cx, cy, r - 7 * k, palette.accent, 0.9 * k),
      ticks(cx, cy, { outer: r - 7 * k, inner: r - 15 * k, count: 120, every: 5, color: palette.accent, width: k }),
      `<path d="${quarterTicks}" stroke="${palette.accent}" stroke-width="${round(2.4 * k)}" fill="none"/>`,
      ring(cx, cy, r - 24 * k, palette.faint, k),
      ring(cx, cy, r - 38 * k, palette.faint, 0.8 * k),
      ring(cx, cy, r - 50 * k, palette.faint, 0.8 * k),
      angle > 0 ? hatch(ids, dayArc, { box, color: palette.accent, angle: 45, spacing: 3.2 * k, width: 0.8 * k, outline: 0.9 * k }) : "",
      `<path d="${zeroMark}" fill="${palette.accent}"/>`,
      `<path d="${hand}" fill="${palette.bg}"/>`,
      hatch(ids, hand, { box, color: palette.ink, angle: angle + 90, spacing: 1.8 * k, width: 0.8 * k, outline: 1.3 * k }),
      `<circle cx="${round(weight[0])}" cy="${round(weight[1])}" r="${round(5 * k)}" fill="${palette.bg}" stroke="${palette.ink}" stroke-width="${round(1.4 * k)}"/>`,
      `<circle cx="${round(cx)}" cy="${round(cy)}" r="${round(6 * k)}" fill="${palette.bg}" stroke="${palette.accent}" stroke-width="${round(1.6 * k)}"/>`,
      `<circle cx="${round(cx)}" cy="${round(cy)}" r="${round(2.4 * k)}" fill="${palette.ink}"/>`,
    ].join("");
  },
};
