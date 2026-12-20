import { alongBand, cubicAt, ellipsePoints, hatch, idSequence, limbPoints, medallion, pathOf, polar, rotate, round, type Cubic, type Point } from "@/lib/certificate/themes/engrave";
import type { ThemeDrawing } from "@/lib/certificate/themes/types";

// Nowruz: a branch of almond blossom under the new year's sun, its rays
// straight and flame-like in turn; a band of small blossoms.

/** An almond blossom: five notched petals blushed at the heart, and a ring of stamens. */
function blossom(ids: () => string, x: number, y: number, size: number, tilt: number, palette: { accent: string; ink: string; bg: string }, k: number): string {
  const box = { x: x - size * 1.2, y: y - size * 1.2, width: size * 2.4, height: size * 2.4 };
  const petal = (degrees: number) => {
    const p = (px: number, py: number) => rotate([x + px * size, y + py * size], [x, y], degrees).map(round).join(" ");
    return `M${p(0, 0)}C${p(-0.44, -0.3)} ${p(-0.52, -0.86)} ${p(-0.17, -1)}Q${p(0, -0.9)} ${p(0.17, -1)}C${p(0.52, -0.86)} ${p(0.44, -0.3)} ${p(0, 0)}Z`;
  };
  const petals = [0, 1, 2, 3, 4].map((i) => petal(tilt + i * 72)).join("");
  const heart = pathOf(ellipsePoints(x, y, size * 0.5, size * 0.5, 0, 48));
  const stamens = Array.from({ length: 10 }, (_, i) => {
    const [ex, ey] = polar(x, y, size * (i % 2 === 0 ? 0.42 : 0.34), tilt + i * 36 + 18);
    return { line: `M${round(x)} ${round(y)}L${round(ex)} ${round(ey)}`, tip: `<circle cx="${round(ex)}" cy="${round(ey)}" r="${round(0.9 * k)}" fill="${palette.accent}"/>` };
  });
  const clip = ids();
  return [
    `<path d="${petals}" fill="${palette.bg}"/>`,
    `<clipPath id="${clip}"><path d="${petals}"/></clipPath>`,
    `<g clip-path="url(#${clip})">${hatch(ids, heart, { box, color: palette.accent, angle: tilt + 30, spacing: 1.5 * k, width: 0.6 * k })}</g>`,
    `<path d="${petals}" stroke="${palette.ink}" stroke-width="${round(1 * k)}" stroke-linejoin="round" fill="none"/>`,
    `<path d="${stamens.map((s) => s.line).join("")}" stroke="${palette.ink}" stroke-width="${round(0.5 * k)}"/>`,
    stamens.map((s) => s.tip).join(""),
    `<circle cx="${round(x)}" cy="${round(y)}" r="${round(1.6 * k)}" fill="${palette.ink}"/>`,
  ].join("");
}

export const nowruz: ThemeDrawing = {
  band: (frame) => {
    const { band, palette } = frame;
    const f = band / 24;
    const step = 22 * f;
    return alongBand(frame, step, (x, y, vertical) => {
      if (Math.floor((vertical ? y : x) / step) % 2 === 0) return `<circle cx="${round(x)}" cy="${round(y)}" r="${round(1.2 * f)}" fill="${palette.accent}"/>`;
      const petals = [0, 72, 144, 216, 288]
        .map((degrees) => {
          const [px, py] = polar(x, y, 3.2 * f, degrees);
          return `<circle cx="${round(px)}" cy="${round(py)}" r="${round(2.3 * f)}" fill="${palette.accent}"/>`;
        })
        .join("");
      return `${petals}<circle cx="${round(x)}" cy="${round(y)}" r="${round(1.3 * f)}" fill="${palette.bg}"/>`;
    });
  },

  emblem: ({ cx, cy, r, palette }) => {
    const k = r / 108;
    const ids = idSequence("nowruz-");
    const { accent, ink, bg } = palette;
    const box = { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r };
    const u = (x: number, y: number): Point => [cx + x * k, cy + y * k];
    const stroke = (color: string, width: number) => `stroke="${color}" stroke-width="${round(width * k)}" stroke-linecap="round" stroke-linejoin="round" fill="none"`;

    // The sun: engraved in rules, rays straight and flame-like in turn.
    const [sx, sy, sr] = [cx + 30 * k, cy - 32 * k, 19 * k];
    const rules: string[] = [];
    for (let dy = -sr + 1.6 * k; dy < sr; dy += 2.6 * k) {
      const half = Math.sqrt(sr ** 2 - dy ** 2);
      rules.push(`M${round(sx - half)} ${round(sy + dy)}L${round(sx + half)} ${round(sy + dy)}`);
    }
    const rays = Array.from({ length: 16 }, (_, i) => {
      const degrees = i * 22.5;
      if (i % 2 === 0) {
        const [x1, y1] = polar(sx, sy, sr + 5 * k, degrees);
        const [x2, y2] = polar(sx, sy, sr + 19 * k, degrees);
        return `M${round(x1)} ${round(y1)}L${round(x2)} ${round(y2)}`;
      }
      // A flame: a wave along the ray, swelling in the middle and closing at both ends.
      return Array.from({ length: 25 }, (_, j) => {
        const s = j / 24;
        const [bx, by] = polar(sx, sy, sr + (5 + 15 * s) * k, degrees);
        const [px, py] = polar(bx, by, 1.8 * k * Math.sin(Math.PI * s) * Math.sin(3 * Math.PI * s), degrees + 90);
        return `${j === 0 ? "M" : "L"}${round(px)} ${round(py)}`;
      }).join("");
    }).join("");

    // The branch and its twigs, engraved as bark.
    const bough = (points: readonly (readonly [number, number, number])[]) => {
      const outline = pathOf(limbPoints(points.map(([x, y, w]) => [cx + x * k, cy + y * k, w * k] as const)));
      return [
        `<path d="${outline}" fill="${bg}"/>`,
        hatch(ids, outline, { box, color: ink, angle: 62, spacing: 1.7 * k, width: 0.6 * k }),
        `<path d="${outline}" ${stroke(ink, 1)}/>`,
      ].join("");
    };
    const bud = (x: number, y: number, tilt: number) => {
      const outline = pathOf(ellipsePoints(cx + x * k, cy + y * k, 3 * k, 5 * k, tilt, 36));
      const [bx, by] = rotate([cx + x * k, cy + (y + 5) * k], [cx + x * k, cy + y * k], tilt);
      return [
        `<path d="${outline}" fill="${bg}"/>`,
        hatch(ids, outline, { box, color: accent, angle: tilt + 45, spacing: 1.4 * k, width: 0.6 * k, outline: 0.9 * k }),
        `<path d="M${round(bx - 2.4 * k)} ${round(by - 1.6 * k)}L${round(bx)} ${round(by + 1.6 * k)}L${round(bx + 2.4 * k)} ${round(by - 1.6 * k)}" ${stroke(ink, 0.9)}/>`,
      ].join("");
    };
    const leaf = (base: Point, degrees: number, length: number) => {
      const midrib: Cubic = [u(...base), polar(...u(...base), length * 0.35 * k, degrees - 10), polar(...u(...base), length * 0.7 * k, degrees + 6), polar(...u(...base), length * k, degrees)];
      const edge = (side: 1 | -1) =>
        Array.from({ length: 11 }, (_, i) => {
          const { point: [x, y], degrees: heading } = cubicAt(midrib, i / 10);
          return polar(x, y, Math.sin((Math.PI * i) / 10) * length * 0.28 * k, heading + side * 90);
        });
      const outline = pathOf([...edge(1), ...edge(-1).reverse()]);
      return [
        `<path d="${outline}" fill="${bg}"/>`,
        hatch(ids, outline, { box, color: ink, angle: degrees + 40, spacing: 1.8 * k, width: 0.5 * k }),
        `<path d="${outline}" ${stroke(ink, 0.9)}/>`,
      ].join("");
    };

    return [
      medallion(cx, cy, r, accent, palette.faint),
      `<path d="${rays}" ${stroke(accent, 1)}/>`,
      `<circle cx="${round(sx)}" cy="${round(sy)}" r="${round(sr)}" fill="${bg}"/>`,
      `<path d="${rules.join("")}" ${stroke(accent, 0.9)}/>`,
      `<circle cx="${round(sx)}" cy="${round(sy)}" r="${round(sr)}" ${stroke(ink, 1.3)}/>`,
      leaf([-36, 34], 150, 22),
      leaf([0, 24], 100, 18),
      bough([[-72, 54, 7], [-52, 42, 6], [-30, 32, 5], [-8, 24, 4], [10, 18, 2.6]]),
      bough([[-30, 32, 3.6], [-30, 16, 3], [-24, 2, 2.4], [-16, -8, 1.8]]),
      bough([[-4, 23, 3], [10, 30, 2.4], [22, 38, 2], [32, 44, 1.6]]),
      bud(-58, 40, -30),
      bud(-26, 8, -20),
      bud(24, 32, 40),
      blossom(ids, cx - 16 * k, cy - 14 * k, 14 * k, 8, palette, k),
      blossom(ids, cx + 12 * k, cy + 14 * k, 15 * k, -12, palette, k),
      blossom(ids, cx + 36 * k, cy + 50 * k, 12 * k, 20, palette, k),
      blossom(ids, cx - 46 * k, cy + 30 * k, 11 * k, -30, palette, k),
    ].join("");
  },
};
