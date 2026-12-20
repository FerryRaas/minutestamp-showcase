import { alongBand, cubicAt, cubicPath, ellipsePoints, hatch, idSequence, limbPoints, medallion, pathOf, polar, round, type Cubic, type Point } from "@/lib/certificate/themes/engrave";
import type { ThemeDrawing } from "@/lib/certificate/themes/types";

// International Workers' Day: a toothed gear with spokes and hub, and a
// sheaf of three ears of wheat bound across it, for work in the workshop and the field;
// kept clear of any political emblem, star or colour. A band of small gear teeth.

/** A gear's outline: `teeth` teeth between a root and a tip radius. */
function gearPoints(x: number, y: number, root: number, tip: number, teeth: number): Point[] {
  const pitch = 360 / teeth;
  return Array.from({ length: teeth }, (_, i) => {
    const a = i * pitch;
    return [polar(x, y, root, a - pitch * 0.5), polar(x, y, root, a - pitch * 0.3), polar(x, y, tip, a - pitch * 0.18), polar(x, y, tip, a + pitch * 0.18), polar(x, y, root, a + pitch * 0.3)];
  }).flat();
}

export const internationalWorkersDay: ThemeDrawing = {
  band: (frame) => {
    const { band, palette } = frame;
    const f = band / 24;
    return alongBand(frame, 24 * f, (x, y) => {
      const gear = pathOf(gearPoints(x, y, 4 * f, 6 * f, 8));
      return `<path d="${gear}" fill="${palette.accent}"/><circle cx="${round(x)}" cy="${round(y)}" r="${round(1.8 * f)}" fill="${palette.bg}"/>`;
    });
  },

  emblem: ({ cx, cy, r, palette }) => {
    const k = r / 108;
    const ids = idSequence("workers-day-");
    const { accent, ink, bg } = palette;
    const box = { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r };
    const stroke = (color: string, width: number) => `stroke="${color}" stroke-width="${round(width * k)}" stroke-linecap="round" stroke-linejoin="round" fill="none"`;
    const u = (x: number, y: number): Point => [cx + x * k, cy + y * k];

    // The gear.
    const [gx, gy] = u(14, -4);
    const body = pathOf(gearPoints(gx, gy, 37 * k, 45 * k, 12));
    const spokes = [0, 72, 144, 216, 288].map((degrees) => {
      const [ax, ay] = polar(gx, gy, 9 * k, degrees);
      const [bx, by] = polar(gx, gy, 26 * k, degrees);
      return pathOf(limbPoints([[ax, ay, 7 * k], [bx, by, 5 * k]]));
    });
    const hub = `M${round(gx - 11 * k)} ${round(gy)}A${round(11 * k)} ${round(11 * k)} 0 1 0 ${round(gx + 11 * k)} ${round(gy)}A${round(11 * k)} ${round(11 * k)} 0 1 0 ${round(gx - 11 * k)} ${round(gy)}Z`;

    // The sheaf: three ears, plump grains in pairs up each head, angled out from the stalk
    // towards the tip, a long awn from each grain.
    const ear = (stalk: Cubic) => {
      const grains: string[] = [];
      const awns: string[] = [];
      for (let i = 0; i < 9; i += 1) {
        const t = 0.55 + i * 0.05;
        const { point: [x, y], degrees: heading } = cubicAt(stalk, t);
        const size = 1 - i * 0.045;
        for (const side of [-1, 1]) {
          const axis = heading + side * 30;
          const [ax, ay] = polar(x, y, 3.2 * k * size, axis + 90);
          grains.push(pathOf(ellipsePoints(ax, ay, 2.8 * k * size, 5.4 * k * size, axis + 90, 28)));
          const [ex, ey] = polar(ax, ay, 5.4 * k * size, axis + 90);
          const [fx, fy] = polar(ex, ey, 17 * k * size, heading + 90 + side * 10);
          awns.push(`M${round(ex)} ${round(ey)}L${round(fx)} ${round(fy)}`);
        }
      }
      const { point: [tx, ty], degrees: heading } = cubicAt(stalk, 1);
      const [ax, ay] = polar(tx, ty, 18 * k, heading + 90);
      awns.push(`M${round(tx)} ${round(ty)}L${round(ax)} ${round(ay)}`);
      return [
        `<path d="${cubicPath(stalk)}" ${stroke(ink, 1.5)}/>`,
        `<path d="${awns.join("")}" ${stroke(ink, 0.55)}/>`,
        grains.map((grain) => `<path d="${grain}" fill="${bg}"/>${hatch(ids, grain, { box, color: ink, angle: heading + 45, spacing: 1.5 * k, width: 0.45 * k, outline: 1 * k })}`).join(""),
      ].join("");
    };
    const stalks: Cubic[] = [
      [u(-30, 70), u(-34, 40), u(-44, 2), u(-52, -40)],
      [u(-26, 70), u(-26, 36), u(-24, -6), u(-18, -52)],
      [u(-22, 70), u(-16, 42), u(-2, 8), u(16, -34)],
    ];
    const blade = pathOf(limbPoints([[-26, 46, 0.8], [-38, 36, 4.5], [-52, 30, 4], [-66, 30, 0.6]].map(([x, y, w]) => [cx + x * k, cy + y * k, w * k] as const)));
    const tie = pathOf(limbPoints([[-35, 52, 6], [-17, 52, 6]].map(([x, y, w]) => [cx + x * k, cy + y * k, w * k] as const)));

    return [
      medallion(cx, cy, r, accent, palette.faint),
      `<path d="${body}" fill="${bg}"/>`,
      hatch(ids, body, { box, color: accent, angle: 45, spacing: 2.4 * k, width: 0.6 * k }),
      `<path d="${body}" ${stroke(ink, 1.4)}/>`,
      `<circle cx="${round(gx)}" cy="${round(gy)}" r="${round(28 * k)}" fill="${bg}" stroke="${ink}" stroke-width="${round(1.2 * k)}"/>`,
      `<circle cx="${round(gx)}" cy="${round(gy)}" r="${round(31 * k)}" ${stroke(ink, 0.6)}/>`,
      ...spokes.map((spoke) => `<path d="${spoke}" fill="${bg}"/>${hatch(ids, spoke, { box, color: accent, angle: -45, spacing: 1.8 * k, width: 0.6 * k, outline: 1.1 * k })}`),
      `<path d="${hub}" fill="${bg}"/>`,
      hatch(ids, hub, { box, color: ink, angle: 45, spacing: 1.6 * k, width: 0.6 * k, outline: 1.2 * k }),
      `<circle cx="${round(gx)}" cy="${round(gy)}" r="${round(3.6 * k)}" fill="${bg}" stroke="${ink}" stroke-width="${round(0.9 * k)}"/>`,
      `<path d="${blade}" fill="${bg}"/>`,
      hatch(ids, blade, { box, color: ink, angle: 20, spacing: 1.6 * k, width: 0.5 * k, outline: 1 * k }),
      ...stalks.map(ear),
      `<path d="${tie}" fill="${bg}"/>`,
      hatch(ids, tie, { box, color: accent, angle: 90, spacing: 1.4 * k, width: 0.6 * k, outline: 1.1 * k }),
    ].join("");
  },
};
