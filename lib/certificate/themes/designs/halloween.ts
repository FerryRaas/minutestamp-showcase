import { alongBand, ellipsePoints, hatch, idSequence, medallion, pathOf, rotate, round, type Point } from "@/lib/certificate/themes/engrave";
import type { ThemeDrawing } from "@/lib/certificate/themes/types";

// Halloween: a carved pumpkin lit from within, bats crossing a full moon;
// a band of small bats and dots.

/** A bat in flight, `span` from wingtip to wingtip, as a path. */
function batPath(x: number, y: number, span: number, tilt: number): string {
  const s = span / 2;
  const p = (px: number, py: number) => rotate([x + px * s, y + py * s], [x, y], tilt).map(round).join(" ");
  // The trailing edge scallops between finger tips, wingtip to body on the right.
  const fingers: readonly Point[] = [[1, -0.16], [0.72, 0.1], [0.44, 0.16], [0.12, 0.2]];
  const scallops = (points: readonly Point[]) =>
    points
      .slice(1)
      .map(([bx, by], i) => {
        const [ax, ay] = points[i];
        return `Q${p((ax + bx) / 2, (ay + by) / 2 - 0.1)} ${p(bx, by)}`;
      })
      .join("");
  const mirrored = fingers.map(([fx, fy]): Point => [-fx, fy]).reverse();
  return [
    `M${p(0.05, -0.26)}L${p(0.1, -0.12)}`,
    `Q${p(0.5, -0.46)} ${p(1, -0.16)}`,
    scallops(fingers),
    `L${p(0, 0.3)}L${p(-0.12, 0.2)}`,
    scallops(mirrored),
    `Q${p(-0.5, -0.46)} ${p(-0.1, -0.12)}L${p(-0.05, -0.26)}L${p(0, -0.12)}Z`,
  ].join("");
}

export const halloween: ThemeDrawing = {
  band: (frame) => {
    const { band, palette } = frame;
    const f = band / 24;
    const step = 26 * f;
    return alongBand(frame, step, (x, y, vertical) =>
      Math.floor((vertical ? y : x) / step) % 2 === 0
        ? `<circle cx="${round(x)}" cy="${round(y)}" r="${round(1.3 * f)}" fill="${palette.accent}"/>`
        : `<path d="${batPath(x, y + 1 * f, 19 * f, 0)}" fill="${palette.accent}"/>`,
    );
  },

  emblem: ({ cx, cy, r, palette }) => {
    const k = r / 108;
    const ids = idSequence("halloween-");
    const { accent, ink, bg } = palette;
    const box = { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r };
    const X = (x: number) => round(cx + x * k);
    const Y = (y: number) => round(cy + y * k);
    const stroke = (color: string, width: number) => `stroke="${color}" stroke-width="${round(width * k)}" stroke-linecap="round" stroke-linejoin="round" fill="none"`;
    const poly = (points: readonly Point[]) => pathOf(points.map(([x, y]): Point => [cx + x * k, cy + y * k]));

    // The moon, faintly engraved, with a few craters.
    const moon = { x: cx + 30 * k, y: cy - 34 * k, r: 26 * k };
    const moonPath = pathOf(ellipsePoints(moon.x, moon.y, moon.r, moon.r));
    const craters = [[-8, -6, 4], [9, 5, 5.5], [-3, 12, 2.6], [12, -12, 2.2]]
      .map(([dx, dy, cr]) => `<circle cx="${round(moon.x + dx * k)}" cy="${round(moon.y + dy * k)}" r="${round(cr * k)}" ${stroke(accent, 0.7)}/>`)
      .join("");

    // The pumpkin: five lobes, the outer ones behind, each with a rib towards its edge.
    const pumpkinY = 34;
    const lobe = (x: number, rx: number, ry: number, dy: number, spacing: number) => {
      const outline = pathOf(ellipsePoints(cx + x * k, cy + (pumpkinY + dy) * k, rx * k, ry * k));
      const side = Math.sign(x);
      const rib = Array.from({ length: 25 }, (_, i): Point => {
        const t = -Math.PI / 2 + (Math.PI * i) / 24;
        return [cx + (x + side * rx * 0.5 * Math.cos(t)) * k, cy + (pumpkinY + dy + ry * 0.86 * Math.sin(t)) * k];
      });
      return [
        `<path d="${outline}" fill="${bg}"/>`,
        hatch(ids, outline, { box, color: accent, angle: 90, spacing: spacing * k, width: 0.7 * k }),
        side === 0 ? "" : `<path d="${pathOf(rib, false)}" ${stroke(ink, 0.7)}/>`,
        `<path d="${outline}" ${stroke(ink, 1.3)}/>`,
      ].join("");
    };
    const stem = `M${X(-4)} ${Y(9)}C${X(-4)} ${Y(1)} ${X(-1)} ${Y(-4)} ${X(4)} ${Y(-8)}L${X(7.5)} ${Y(-5)}C${X(3)} ${Y(-1)} ${X(3)} ${Y(3)} ${X(4)} ${Y(9)}Z`;
    const tendril = `M${X(4)} ${Y(5)}c${round(8 * k)} ${round(-2 * k)} ${round(12 * k)} ${round(-10 * k)} ${round(6 * k)} ${round(-12 * k)}c${round(-4 * k)} ${round(-1 * k)} ${round(-4 * k)} ${round(5 * k)} ${round(1 * k)} ${round(3 * k)}`;

    // The carving, lit from within.
    const eyes = [poly([[-23, 28], [-9, 28], [-15, 17]]), poly([[23, 28], [9, 28], [15, 17]])];
    const nose = poly([[-3.5, 37], [3.5, 37], [0, 31]]);
    const mouth = poly([
      [-26, 41], [-18, 45], [-13, 41.5], [-7, 46], [-2, 42], [2, 42], [7, 46], [13, 41.5], [18, 45], [26, 41],
      [21, 49], [11, 54], [5, 55], [3, 50], [-3, 50], [-5, 55], [-11, 54], [-21, 49],
    ]);
    const carving = [...eyes, nose, mouth].map((d) => `<path d="${d}" fill="${ink}" stroke="${accent}" stroke-width="${round(1.2 * k)}" stroke-linejoin="round"/>`).join("");

    return [
      medallion(cx, cy, r, accent, palette.faint),
      hatch(ids, moonPath, { box, color: accent, angle: 0, spacing: 3.2 * k, width: 0.5 * k, outline: 1.1 * k }),
      craters,
      `<path d="${batPath(moon.x - 2 * k, moon.y + 2 * k, 26 * k, 8)}" fill="${bg}" stroke="${ink}" stroke-width="${round(0.9 * k)}" stroke-linejoin="round"/>`,
      `<path d="${batPath(cx - 42 * k, cy - 38 * k, 30 * k, -12)}${batPath(cx - 12 * k, cy - 60 * k, 17 * k, 10)}${batPath(cx + 62 * k, cy - 2 * k, 13 * k, -6)}" fill="${ink}"/>`,
      lobe(-30, 17, 23, 2, 2),
      lobe(30, 17, 23, 2, 2),
      lobe(-15, 19, 26, 0, 2.6),
      lobe(15, 19, 26, 0, 2.6),
      lobe(0, 16, 27, 0, 3.4),
      `<path d="${stem}" fill="${bg}"/>`,
      hatch(ids, stem, { box, color: ink, angle: 75, spacing: 1.6 * k, width: 0.6 * k, outline: 1.1 * k }),
      `<path d="${tendril}" ${stroke(ink, 0.9)}/>`,
      carving,
    ].join("");
  },
};
