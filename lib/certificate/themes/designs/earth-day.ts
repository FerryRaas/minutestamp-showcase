import { alongBand, crescentPoints, ellipsePoints, hatch, idSequence, medallion, meridianOf, parallelOf, pathOf, polar, round, sparkle, spherePath, type Point, type SphereView } from "@/lib/certificate/themes/engrave";
import type { ThemeDrawing } from "@/lib/certificate/themes/types";

// Earth Day: the globe in its lines of latitude and longitude, shaded on
// its far side, held in the curve of a great leaf; a band of small leaves.

export const earthDay: ThemeDrawing = {
  band: (frame) => {
    const { band, palette } = frame;
    const f = band / 24;
    const step = 22 * f;
    return alongBand(frame, step, (x, y, vertical) => {
      const degrees = (vertical ? 90 : 0) + (Math.floor((vertical ? y : x) / step) % 2 === 0 ? -35 : 35);
      const tip = polar(x, y, 5.5 * f, degrees + 90);
      const tail = polar(x, y, 5.5 * f, degrees - 90);
      const [lx, ly] = polar(x, y, 3.2 * f, degrees);
      const [rx, ry] = polar(x, y, 3.2 * f, degrees + 180);
      const leaf = `M${round(tail[0])} ${round(tail[1])}Q${round(lx)} ${round(ly)} ${round(tip[0])} ${round(tip[1])}Q${round(rx)} ${round(ry)} ${round(tail[0])} ${round(tail[1])}Z`;
      return `<path d="${leaf}" fill="${palette.accent}"/>`;
    });
  },

  emblem: ({ cx, cy, r, palette }) => {
    const k = r / 108;
    const ids = idSequence("earth-day-");
    const { accent, ink, bg } = palette;
    const box = { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r };
    const stroke = (color: string, width: number) => `stroke="${color}" stroke-width="${round(width * k)}" stroke-linecap="round" stroke-linejoin="round" fill="none"`;
    const u = (x: number, y: number): Point => [cx + x * k, cy + y * k];
    const xy = ([x, y]: Point) => `${round(x)} ${round(y)}`;

    // The globe.
    const [gx, gy, gr] = [cx, cy - 6 * k, 46 * k];
    const view: SphereView = { tilt: -16, elevation: 20 };
    const disc = pathOf(ellipsePoints(gx, gy, gr, gr, 0, 120));
    const shade = pathOf(crescentPoints(gx, gy, gr, [gx - 10 * k, gy - 8 * k], gr, 360));
    const meridians = [-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150, 180].map((lon) => spherePath(gx, gy, gr, meridianOf(lon), view)).join("");
    const parallels = [-60, -30, 30, 60].map((lat) => spherePath(gx, gy, gr, parallelOf(lat), view)).join("");
    const equator = spherePath(gx, gy, gr, parallelOf(0), view);

    // The leaf: its stalk at the left, its tip at the right, cupped beneath the globe.
    const [base, tip] = [u(-62, 24), u(58, 20)];
    const quad = (control: Point, t: number): Point => [
      (1 - t) ** 2 * base[0] + 2 * (1 - t) * t * control[0] + t * t * tip[0],
      (1 - t) ** 2 * base[1] + 2 * (1 - t) * t * control[1] + t * t * tip[1],
    ];
    const [upper, midrib, lower] = [u(0, 58), u(2, 80), u(4, 102)];
    const outline = `M${xy(base)}Q${xy(upper)} ${xy(tip)}Q${xy(lower)} ${xy(base)}Z`;
    const veins: string[] = [];
    for (let t = 0.14; t < 0.86; t += 0.09) {
      const from = quad(midrib, t);
      for (const edge of [upper, lower]) {
        const to = quad(edge, t + 0.08);
        const bend: Point = [(from[0] + to[0]) / 2 + 2 * k, (from[1] + to[1]) / 2];
        veins.push(`M${xy(from)}Q${xy(bend)} ${xy(to)}`);
      }
    }

    return [
      medallion(cx, cy, r, accent, palette.faint),
      `<path d="${disc}" fill="${bg}"/>`,
      hatch(ids, disc, { box, color: accent, angle: -16, spacing: 2.8 * k, width: 0.5 * k }),
      hatch(ids, shade, { box, color: accent, angle: 40, spacing: 2 * k, width: 0.6 * k }),
      `<path d="${meridians}${parallels}" ${stroke(ink, 0.6)}/>`,
      `<path d="${equator}" ${stroke(ink, 1.1)}/>`,
      `<circle cx="${round(gx)}" cy="${round(gy)}" r="${round(gr)}" ${stroke(ink, 1.5)}/>`,
      `<path d="${outline}" fill="${bg}"/>`,
      hatch(ids, outline, { box, color: ink, angle: 38, spacing: 2.4 * k, width: 0.5 * k }),
      `<path d="${veins.join("")}" ${stroke(ink, 0.6)}/>`,
      `<path d="M${xy(base)}Q${xy(midrib)} ${xy(tip)}" ${stroke(ink, 1.1)}/>`,
      `<path d="${outline}" ${stroke(ink, 1.4)}/>`,
      `<path d="M${xy(base)}c${round(-5 * k)} ${round(-3 * k)} ${round(-9 * k)} ${round(-2 * k)} ${round(-11 * k)} ${round(2 * k)}" ${stroke(ink, 1.6)}/>`,
      sparkle(cx - 54 * k, cy - 46 * k, 4 * k, ink),
      sparkle(cx + 58 * k, cy - 40 * k, 3 * k, accent),
    ].join("");
  },
};
