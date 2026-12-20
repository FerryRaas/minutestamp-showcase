import { hatch, idSequence, pathOf, round, type Point } from "@/lib/certificate/themes/engrave";
import type { Palette } from "@/lib/certificate/themes/types";

// The pen a country's symbol is drawn with.
// Every symbol is drawn in the emblem's own units, the medallion
// 108 from its centre to its rim and its inner ring at 84, so it keeps within about 72 of
// the centre; the pen scales it to the certificate, the coin or the link preview. Engraved
// as the other designs are: a shape laid in the ground colour, ruled with parallel lines,
// and outlined. No colour is written here: the palette is the certificate's.

export type Pen = {
  readonly k: number;
  readonly palette: Palette;
  /** A point in the emblem's units, on the certificate. */
  readonly u: (x: number, y: number) => Point;
  /** The same point, as `x y` for a path. */
  readonly xy: (x: number, y: number) => string;
  /** A polygon through points in the emblem's units. */
  readonly poly: (points: readonly (readonly [number, number])[], close?: boolean) => string;
  /** A smooth curve through points in the emblem's units (Catmull-Rom), closed or open. */
  readonly smooth: (points: readonly (readonly [number, number])[], close?: boolean) => string;
  /** A circle in the emblem's units. */
  readonly circle: (x: number, y: number, r: number) => string;
  /** A shape laid in the ground colour, ruled at `angle` degrees, and outlined. */
  readonly engrave: (
    d: string,
    spec: { readonly angle: number; readonly spacing: number; readonly color?: string; readonly width?: number; readonly outline?: number; readonly outlineColor?: string },
  ) => string;
  /** A stroke along `d`. */
  readonly line: (d: string, spec?: { readonly color?: string; readonly width?: number; readonly opacity?: number }) => string;
  /** A shape filled solid. */
  readonly solid: (d: string, color?: string, opacity?: number) => string;
};

/** A country's symbol: the SVG drawn inside the medallion, in the pen's units. */
export type NationalSymbol = (pen: Pen) => string;

export function penFor({ cx, cy, r, palette }: { cx: number; cy: number; r: number; palette: Palette }, prefix: string): Pen {
  const k = r / 108;
  const ids = idSequence(prefix);
  const box = { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r };
  const u = (x: number, y: number): Point => [cx + x * k, cy + y * k];
  const xy = (x: number, y: number) => u(x, y).map(round).join(" ");
  const stroke = (color: string, width: number, opacity = 1) =>
    `stroke="${color}" stroke-width="${round(width * k)}" stroke-linecap="round" stroke-linejoin="round" fill="none"${opacity === 1 ? "" : ` stroke-opacity="${opacity}"`}`;

  const smooth = (points: readonly (readonly [number, number])[], close = true): string => {
    const n = points.length;
    const at = (i: number) => points[close ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
    const segments: string[] = [`M${xy(points[0][0], points[0][1])}`];
    const last = close ? n : n - 1;
    for (let i = 0; i < last; i += 1) {
      const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      const c1: [number, number] = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2: [number, number] = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      segments.push(`C${xy(c1[0], c1[1])} ${xy(c2[0], c2[1])} ${xy(p2[0], p2[1])}`);
    }
    return segments.join("") + (close ? "Z" : "");
  };

  return {
    k,
    palette,
    u,
    xy,
    poly: (points, close = true) => pathOf(points.map(([x, y]) => u(x, y)), close),
    smooth,
    circle: (x, y, radius) => {
      const [px, py] = u(x - radius, y);
      const d = round(2 * radius * k);
      const rr = round(radius * k);
      return `M${round(px)} ${round(py)}a${rr} ${rr} 0 1 0 ${d} 0a${rr} ${rr} 0 1 0 -${d} 0Z`;
    },
    engrave: (d, { angle, spacing, color = palette.accent, width = 0.55, outline = 1.2, outlineColor = palette.ink }) =>
      [
        `<path d="${d}" fill="${palette.bg}"/>`,
        hatch(ids, d, { box, color, angle, spacing: spacing * k, width: width * k }),
        outline > 0 ? `<path d="${d}" ${stroke(outlineColor, outline)}/>` : "",
      ].join(""),
    line: (d, { color = palette.ink, width = 1, opacity = 1 } = {}) => `<path d="${d}" ${stroke(color, width, opacity)}/>`,
    solid: (d, color = palette.ink, opacity = 1) => `<path d="${d}" fill="${color}"${opacity === 1 ? "" : ` fill-opacity="${opacity}"`}/>`,
  };
}

/** Points along a quadratic curve from `a` through the pull of `c` to `b`, `count` of them. */
export function quadPoints(a: readonly [number, number], c: readonly [number, number], b: readonly [number, number], count: number): [number, number][] {
  return Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    const s = 1 - t;
    return [s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]];
  });
}

/** A ground line with a few strokes of sand beneath it, from `x1` to `x2` at `y`. */
export function ground(pen: Pen, x1: number, x2: number, y: number): string {
  const sand = Array.from({ length: 6 }, (_, i) => {
    const x = x1 + ((x2 - x1) * (i + 0.5)) / 6;
    const w = (x2 - x1) / 14;
    return `M${pen.xy(x - w, y + 4 + (i % 2) * 2)}L${pen.xy(x + w, y + 4 + (i % 2) * 2)}`;
  }).join("");
  return [pen.line(pen.smooth([[x1, y + 1], [(x1 + x2) / 2, y - 2], [x2, y + 1]], false), { width: 1.2 }), pen.line(sand, { color: pen.palette.accent, width: 0.8 })].join("");
}
