import { alongBand, hatch, idSequence, medallion, polar, round, sparkle } from "@/lib/certificate/themes/engrave";
import type { ThemeDrawing } from "@/lib/certificate/themes/types";

// New Year's Eve: fireworks bursting over a city at night, its clock
// tower at midnight; a band of small bursts and dots.

/** One firework: rays long and short in turn, each ending in a spark, a ring of embers. */
function burst(x: number, y: number, radius: number, rays: number, color: string, k: number): string {
  const lines: string[] = [];
  const sparks: string[] = [];
  for (let i = 0; i < rays; i += 1) {
    const degrees = (360 * i) / rays;
    const reach = i % 2 === 0 ? 1 : 0.74;
    const [x1, y1] = polar(x, y, radius * 0.3, degrees);
    const [x2, y2] = polar(x, y, radius * reach * 0.86, degrees);
    const [sx, sy] = polar(x, y, radius * reach, degrees);
    lines.push(`M${round(x1)} ${round(y1)}L${round(x2)} ${round(y2)}`);
    sparks.push(`<circle cx="${round(sx)}" cy="${round(sy)}" r="${round((i % 2 === 0 ? 1.3 : 0.9) * k)}" fill="${color}"/>`);
    const [ex, ey] = polar(x, y, radius * 0.56, degrees + 180 / rays);
    sparks.push(`<circle cx="${round(ex)}" cy="${round(ey)}" r="${round(0.6 * k)}" fill="${color}"/>`);
  }
  return `<path d="${lines.join("")}" stroke="${color}" stroke-width="${round(0.9 * k)}" stroke-linecap="round"/>${sparks.join("")}<circle cx="${round(x)}" cy="${round(y)}" r="${round(1.4 * k)}" fill="${color}"/>`;
}

/** Rooftops left to right, in medallion units: [from, to, top]. */
const SKYLINE: readonly (readonly [number, number, number])[] = [
  [-86, -66, 44], [-66, -50, 32], [-50, -34, 40], [-34, -22, 24], [-22, -12, 36],
  [12, 24, 30], [24, 40, 20], [40, 54, 34], [54, 68, 26], [68, 86, 40],
];

export const newYearsEve: ThemeDrawing = {
  band: (frame) => {
    const { band, palette } = frame;
    const f = band / 24;
    const step = 22 * f;
    return alongBand(frame, step, (x, y, vertical) => {
      if (Math.floor((vertical ? y : x) / step) % 2 === 0) return `<circle cx="${round(x)}" cy="${round(y)}" r="${round(1.4 * f)}" fill="${palette.accent}"/>`;
      return burst(x, y, 8 * f, 12, palette.accent, 0.7 * f);
    });
  },

  emblem: ({ cx, cy, r, palette }) => {
    const k = r / 108;
    const ids = idSequence("new-years-eve-");
    const { accent, ink, bg } = palette;
    const box = { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r };
    const X = (x: number) => round(cx + x * k);
    const Y = (y: number) => round(cy + y * k);
    const clip = ids();

    // The rising trails, then the bursts.
    const trails = `M${X(-26)} ${Y(30)}Q${X(-30)} ${Y(8)} ${X(-30)} ${Y(-18)}M${X(30)} ${Y(24)}Q${X(34)} ${Y(4)} ${X(34)} ${Y(-12)}`;

    // The city: rooftops engraved in upright rules, lit windows, and the clock tower.
    const blocks = SKYLINE.map(([from, to, top]) => `M${X(from)} ${Y(top)}L${X(to)} ${Y(top)}L${X(to)} ${Y(90)}L${X(from)} ${Y(90)}Z`).join("");
    const windows: string[] = [];
    SKYLINE.forEach(([from, to, top], b) => {
      for (let wy = top + 5; wy < 84; wy += 7) {
        for (let wx = from + 3; wx < to - 3; wx += 5) {
          if ((b * 7 + wx * 3 + wy * 5) % 11 < 4) windows.push(`<rect x="${X(wx)}" y="${Y(wy)}" width="${round(1.8 * k)}" height="${round(2.6 * k)}" fill="${accent}"/>`);
        }
      }
    });
    const tower = `M${X(-12)} ${Y(90)}L${X(-12)} ${Y(14)}L${X(-9)} ${Y(14)}L${X(-9)} ${Y(4)}L${X(0)} ${Y(-14)}L${X(9)} ${Y(4)}L${X(9)} ${Y(14)}L${X(12)} ${Y(14)}L${X(12)} ${Y(90)}Z`;
    const face = { x: cx, y: cy + 24 * k, r: 6.6 * k };
    const faceTicks = Array.from({ length: 12 }, (_, i) => {
      const [x1, y1] = polar(face.x, face.y, face.r - 0.6 * k, i * 30);
      const [x2, y2] = polar(face.x, face.y, face.r - 2 * k, i * 30);
      return `M${round(x1)} ${round(y1)}L${round(x2)} ${round(y2)}`;
    }).join("");

    return [
      medallion(cx, cy, r, accent, palette.faint),
      `<clipPath id="${clip}"><circle cx="${round(cx)}" cy="${round(cy)}" r="${round(r - 25 * k)}"/></clipPath>`,
      `<g clip-path="url(#${clip})">`,
      `<path d="${trails}" stroke="${ink}" stroke-width="${round(0.8 * k)}" stroke-dasharray="${round(1 * k)} ${round(3 * k)}" stroke-linecap="round" fill="none"/>`,
      burst(cx - 30 * k, cy - 30 * k, 30 * k, 24, ink, k),
      burst(cx + 34 * k, cy - 24 * k, 22 * k, 18, accent, k),
      burst(cx + 6 * k, cy - 58 * k, 11 * k, 12, ink, k),
      burst(cx - 60 * k, cy + 4 * k, 9 * k, 10, accent, k),
      `<path d="${blocks}" fill="${bg}"/>`,
      hatch(ids, blocks, { box, color: accent, angle: 90, spacing: 3 * k, width: 0.5 * k }),
      windows.join(""),
      `<path d="${blocks}" stroke="${ink}" stroke-width="${round(1.1 * k)}" fill="none"/>`,
      `<path d="${tower}" fill="${bg}"/>`,
      hatch(ids, tower, { box, color: ink, angle: 90, spacing: 2.2 * k, width: 0.5 * k }),
      `<path d="${tower}" stroke="${ink}" stroke-width="${round(1.3 * k)}" stroke-linejoin="round" fill="none"/>`,
      `<circle cx="${round(face.x)}" cy="${round(face.y)}" r="${round(face.r)}" fill="${bg}" stroke="${ink}" stroke-width="${round(1.1 * k)}"/>`,
      `<path d="${faceTicks}" stroke="${ink}" stroke-width="${round(0.6 * k)}"/>`,
      // Midnight: both hands straight up.
      `<path d="M${round(face.x)} ${round(face.y)}L${round(face.x)} ${round(face.y - 5.2 * k)}" stroke="${accent}" stroke-width="${round(0.9 * k)}" stroke-linecap="round"/>`,
      `<path d="M${round(face.x)} ${round(face.y)}L${round(face.x)} ${round(face.y - 3.4 * k)}" stroke="${accent}" stroke-width="${round(1.6 * k)}" stroke-linecap="round"/>`,
      `</g>`,
      sparkle(cx + 58 * k, cy - 50 * k, 3.5 * k, ink),
      sparkle(cx - 8 * k, cy - 30 * k, 2.5 * k, accent),
    ].join("");
  },
};
