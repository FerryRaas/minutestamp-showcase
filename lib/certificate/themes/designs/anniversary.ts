import { laurelWreath } from "@/lib/certificate/themes/designs/wedding";
import { alongBand, idSequence, medallion, round, sparkle, type Point } from "@/lib/certificate/themes/engrave";
import type { ThemeDrawing } from "@/lib/certificate/themes/types";

// An anniversary: an endless knot in the shape of infinity, a ribbon
// passing over itself at the crossing, within a wreath of laurel; a band of small
// infinity signs.

/** The lemniscate of Bernoulli, `half` wide either side of its centre, at parameter t. */
function lemniscate(x: number, y: number, half: number, t: number): Point {
  const denominator = 1 + Math.sin(t) ** 2;
  return [x + (half * Math.cos(t)) / denominator, y + (half * Math.sin(t) * Math.cos(t)) / denominator];
}

function lemniscatePath(x: number, y: number, half: number, from: number, to: number, samples: number): string {
  return Array.from({ length: samples + 1 }, (_, i) => {
    const [px, py] = lemniscate(x, y, half, from + ((to - from) * i) / samples);
    return `${i === 0 ? "M" : "L"}${round(px)} ${round(py)}`;
  }).join("");
}

export const anniversary: ThemeDrawing = {
  band: (frame) => {
    const { band, palette } = frame;
    const f = band / 24;
    return alongBand(frame, 26 * f, (x, y, vertical) => {
      const d = lemniscatePath(0, 0, 7 * f, 0, 2 * Math.PI, 48);
      const turn = vertical ? ` rotate(90)` : "";
      return `<path transform="translate(${round(x)} ${round(y)})${turn}" d="${d}Z" stroke="${palette.accent}" stroke-width="${round(1.3 * f)}" fill="none"/>`;
    });
  },

  emblem: ({ cx, cy, r, palette }) => {
    const k = r / 108;
    const ids = idSequence("anniversary-");
    const { accent, ink, bg } = palette;
    const [x, y, half] = [cx, cy - 4 * k, 48 * k];
    const ribbon = (d: string, butt = false) => {
      const cap = butt ? "butt" : "round";
      return [
        `<path d="${d}" stroke="${ink}" stroke-width="${round(9.5 * k)}" stroke-linecap="${cap}" stroke-linejoin="round" fill="none"/>`,
        `<path d="${d}" stroke="${accent}" stroke-width="${round(6.5 * k)}" stroke-linecap="${cap}" stroke-linejoin="round" fill="none"/>`,
        `<path d="${d}" stroke="${bg}" stroke-width="${round(0.9 * k)}" stroke-dasharray="${round(3 * k)} ${round(2.2 * k)}" stroke-linecap="butt" fill="none"/>`,
      ].join("");
    };
    const whole = `${lemniscatePath(x, y, half, 0, 2 * Math.PI, 240)}Z`;
    // The crossing is passed at t = π/2 and t = 3π/2; the first pass is laid over the second.
    const over = lemniscatePath(x, y, half, Math.PI / 2 - 0.42, Math.PI / 2 + 0.42, 40);

    return [
      medallion(cx, cy, r, accent, palette.faint),
      laurelWreath(ids, { cx, cy: cy + 2 * k, radius: 64 * k, reach: 40, leaves: 8, size: 6.6 * k, palette, k }),
      ribbon(whole),
      `<path d="${over}" stroke="${bg}" stroke-width="${round(14 * k)}" stroke-linecap="butt" fill="none"/>`,
      ribbon(over, true),
      sparkle(cx, cy - 46 * k, 5 * k, accent),
      sparkle(cx - 20 * k, cy - 38 * k, 2.8 * k, ink),
      sparkle(cx + 20 * k, cy - 38 * k, 2.8 * k, ink),
    ].join("");
  },
};
