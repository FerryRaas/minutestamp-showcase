import { alongBand, cubicAt as along, cubicPath, medallion, polar, round, type Cubic, type Point } from "@/lib/certificate/themes/engrave";
import type { ThemeDrawing } from "@/lib/certificate/themes/types";

// International Women's Day: a sprig of mimosa, its flowers in round
// downy clusters, its leaves finely feathered; a band of mimosa flowers.

/** A downy flower head: a disc ringed with fine filaments. */
function flower(x: number, y: number, radius: number, color: string, k: number): string {
  const filaments = Array.from({ length: 16 }, (_, i) => {
    const [x1, y1] = polar(x, y, radius * 0.8, i * 22.5);
    const [x2, y2] = polar(x, y, radius * 1.45, i * 22.5 + 6);
    return `M${round(x1)} ${round(y1)}L${round(x2)} ${round(y2)}`;
  }).join("");
  return `<path d="${filaments}" stroke="${color}" stroke-width="${round(0.55 * k)}" stroke-linecap="round"/><circle cx="${round(x)}" cy="${round(y)}" r="${round(radius)}" fill="${color}"/>`;
}

export const internationalWomensDay: ThemeDrawing = {
  band: (frame) => {
    const { band, palette } = frame;
    const f = band / 24;
    const step = 22 * f;
    return alongBand(frame, step, (x, y, vertical) =>
      Math.floor((vertical ? y : x) / step) % 2 === 0
        ? `<circle cx="${round(x)}" cy="${round(y)}" r="${round(1.2 * f)}" fill="${palette.accent}"/>`
        : flower(x, y, 3.4 * f, palette.accent, f),
    );
  },

  emblem: ({ cx, cy, r, palette }) => {
    const k = r / 108;
    const { accent, ink } = palette;
    const u = (x: number, y: number): Point => [cx + x * k, cy + y * k];
    const curve = (a: Point, b: Point, c: Point, d: Point): Cubic => [u(...a), u(...b), u(...c), u(...d)];
    const pathOfCurve = cubicPath;
    const stroke = (color: string, width: number) => `stroke="${color}" stroke-width="${round(width * k)}" stroke-linecap="round" fill="none"`;

    // A feathered leaf: a midrib with paired leaflets, shortening towards the tip.
    const leaf = (c: Cubic, reach: number) => {
      const pinnae: string[] = [];
      for (let i = 1; i < 16; i += 1) {
        const t = i / 16;
        const { point: [x, y], degrees } = along(c, t);
        const length = reach * k * (1 - t * 0.6);
        for (const side of [-1, 1]) {
          const [px, py] = polar(x, y, length, degrees + 90 + side * 52);
          pinnae.push(`M${round(x)} ${round(y)}L${round(px)} ${round(py)}`);
        }
      }
      return `<path d="${pathOfCurve(c)}" ${stroke(ink, 0.9)}/><path d="${pinnae.join("")}" ${stroke(ink, 0.6)}/>`;
    };

    // The stem and its side branches; each cluster of flower heads hangs from a branch's end.
    const stem = curve([-40, 68], [-30, 30], [-8, -12], [28, -56]);
    const branches = [
      curve([-19, 22], [-32, 12], [-46, 2], [-56, -8]),
      curve([-6, 0], [-12, -18], [-18, -36], [-20, -52]),
      curve([10, -30], [24, -28], [38, -22], [50, -12]),
      curve([-30, 46], [-40, 40], [-50, 34], [-58, 30]),
      curve([3, -14], [5, -20], [7, -26], [8, -32]),
    ];
    const clusters: readonly { end: Point; heads: readonly Point[] }[] = [
      { end: branches[0][3], heads: [[-56, -8], [-48, -15], [-46, -1], [-38, -9], [-62, 0], [-52, 7], [-64, -12], [-56, -20]] },
      { end: branches[1][3], heads: [[-20, -52], [-29, -46], [-11, -47], [-24, -38], [-14, -37], [-30, -57], [-12, -59], [-21, -64]] },
      { end: branches[2][3], heads: [[50, -12], [44, -21], [57, -3], [39, -12], [60, -17], [48, -2], [53, -26]] },
      { end: stem[3], heads: [[28, -56], [37, -62], [21, -64], [38, -49], [30, -69], [45, -56]] },
      { end: branches[3][3], heads: [[-58, 30], [-65, 23], [-52, 23], [-66, 34], [-55, 38], [-70, 28]] },
      { end: branches[4][3], heads: [[4, -38], [13, -40], [6, -46], [14, -32]] },
    ];
    const headRadius = 4.6 * k;
    const stalks = clusters
      .flatMap(({ end, heads }) => heads.map(([x, y]) => `M${round(end[0])} ${round(end[1])}L${round(cx + x * k)} ${round(cy + y * k)}`))
      .join("");

    return [
      medallion(cx, cy, r, accent, palette.faint),
      leaf(curve([-24, 40], [-6, 42], [16, 46], [42, 56]), 8),
      leaf(curve([-2, -8], [14, -2], [34, 6], [56, 22]), 8.5),
      `<path d="${[stem, ...branches].map(pathOfCurve).join("")}" ${stroke(ink, 1.5)}/>`,
      `<path d="${stalks}" ${stroke(ink, 0.7)}/>`,
      ...clusters.flatMap(({ heads }) => heads.map(([x, y]) => flower(cx + x * k, cy + y * k, headRadius, accent, k))),
    ].join("");
  },
};
