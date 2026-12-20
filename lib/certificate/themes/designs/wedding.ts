import { alongBand, ellipsePoints, hatch, idSequence, medallion, pathOf, polar, round, type Point } from "@/lib/certificate/themes/engrave";
import type { Palette, ThemeDrawing } from "@/lib/certificate/themes/types";

// A wedding: two rings interlocked, each passing over the other once,
// within a wreath of laurel tied at its foot; a band of small laurel sprigs.

/**
 * A wreath of two laurel branches rising from a bow at the foot of a circle, each from
 * `from` degrees round to `reach` degrees either side of the top.
 */
export function laurelWreath(
  ids: () => string,
  { cx, cy, radius, reach, leaves, size, palette, k }: { cx: number; cy: number; radius: number; reach: number; leaves: number; size: number; palette: Palette; k: number },
): string {
  const box = { x: cx - radius * 1.3, y: cy - radius * 1.3, width: radius * 2.6, height: radius * 2.6 };
  const parts: string[] = [];
  for (const side of [-1, 1]) {
    const start = 180 - side * 14;
    const end = side === 1 ? reach : 360 - reach;
    const arc = Array.from({ length: 41 }, (_, i) => polar(cx, cy, radius, start + ((end - start) * i) / 40));
    parts.push(`<path d="${pathOf(arc, false)}" stroke="${palette.ink}" stroke-width="${round(1.2 * k)}" fill="none"/>`);
    for (let i = 0; i < leaves; i += 1) {
      const degrees = start + ((end - start) * (i + 0.5)) / leaves;
      const [lx, ly] = polar(cx, cy, radius, degrees);
      const scale = 1 - (i / leaves) * 0.35;
      // The branch heads for its tip anticlockwise on the right, clockwise on the left; a pair
      // of leaves leans forward from it, one to each side.
      const towardTip = side === 1 ? degrees - 90 : degrees + 90;
      for (const lean of [-1, 1]) {
        const heading = towardTip + lean * 35;
        const [px, py] = polar(lx, ly, size * scale * 0.9, heading);
        const leaf = pathOf(ellipsePoints(px, py, size * scale * 0.34, size * scale, heading, 28));
        parts.push(
          `<path d="${leaf}" fill="${palette.bg}"/>`,
          hatch(ids, leaf, { box, color: palette.accent, angle: heading + 60, spacing: 1.5 * k, width: 0.5 * k, outline: 0.9 * k }),
        );
      }
    }
  }
  const [fx, fy] = polar(cx, cy, radius, 180);
  const bow = `M${round(fx)} ${round(fy)}c${round(-7 * k)} ${round(-6 * k)} ${round(-12 * k)} ${round(2 * k)} 0 0c${round(7 * k)} ${round(-6 * k)} ${round(12 * k)} ${round(2 * k)} 0 0M${round(fx)} ${round(fy)}l${round(-5 * k)} ${round(9 * k)}M${round(fx)} ${round(fy)}l${round(5 * k)} ${round(9 * k)}`;
  parts.push(`<path d="${bow}" stroke="${palette.ink}" stroke-width="${round(1.2 * k)}" stroke-linecap="round" fill="none"/>`);
  return parts.join("");
}

export const wedding: ThemeDrawing = {
  band: (frame) => {
    const { band, palette } = frame;
    const f = band / 24;
    return alongBand(frame, 24 * f, (x, y, vertical) => {
      // A sprig: two leaves opening in a V from a berry.
      const axis = vertical ? 90 : 0;
      const [bx, by] = polar(x, y, 3 * f, axis + 180);
      const leaf = (lean: number) => {
        const [px, py] = polar(bx, by, 4 * f, axis + lean);
        return `<path d="${pathOf(ellipsePoints(px, py, 1.4 * f, 3.8 * f, axis + lean, 16))}" fill="${palette.accent}"/>`;
      };
      return leaf(-38) + leaf(38) + `<circle cx="${round(bx)}" cy="${round(by)}" r="${round(1.2 * f)}" fill="${palette.accent}"/>`;
    });
  },

  emblem: ({ cx, cy, r, palette }) => {
    const k = r / 108;
    const ids = idSequence("wedding-");
    const { accent, ink, bg } = palette;
    const box = { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r };

    // Two rings, as annuli: engraved, outlined inside and out.
    const [radius, thickness] = [25 * k, 6 * k];
    const centres: [Point, Point] = [[cx - 13 * k, cy - 8 * k], [cx + 13 * k, cy - 2 * k]];
    const ring = ([x, y]: Point, angle: number) => {
      const outer = ellipsePoints(x, y, radius + thickness / 2, radius + thickness / 2, 0, 120);
      const inner = ellipsePoints(x, y, radius - thickness / 2, radius - thickness / 2, 0, 120).reverse();
      const shape = `${pathOf(outer)}${pathOf(inner)}`;
      return [
        `<path d="${shape}" fill="${bg}" fill-rule="evenodd"/>`,
        hatch(ids, shape, { box, color: accent, angle, spacing: 1.8 * k, width: 0.6 * k }),
        `<path d="${pathOf(outer)}${pathOf(inner)}" stroke="${ink}" stroke-width="${round(1.2 * k)}" fill="none"/>`,
      ].join("");
    };

    // The first ring passes over the second at their upper crossing: it is drawn again there,
    // clipped to a small window about that crossing.
    const [[x1, y1], [x2, y2]] = centres;
    const d = Math.hypot(x2 - x1, y2 - y1);
    const a = d / 2;
    const h = Math.sqrt(radius ** 2 - a ** 2);
    const [mx, my] = [(x1 + x2) / 2, (y1 + y2) / 2];
    const upper: Point = [mx + (h * (y2 - y1)) / d, my - (h * (x2 - x1)) / d];
    const window = ids();
    const side = thickness * 1.6;

    return [
      medallion(cx, cy, r, accent, palette.faint),
      laurelWreath(ids, { cx, cy: cy + 2 * k, radius: 62 * k, reach: 34, leaves: 9, size: 6.4 * k, palette, k }),
      ring(centres[0], 60),
      ring(centres[1], -60),
      `<clipPath id="${window}"><rect x="${round(upper[0] - side)}" y="${round(upper[1] - side)}" width="${round(2 * side)}" height="${round(2 * side)}"/></clipPath>`,
      `<g clip-path="url(#${window})">${ring(centres[0], 60)}</g>`,
    ].join("");
  },
};
