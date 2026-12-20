import { alongBand, hatch, idSequence, medallion, pathOf, pinePoints, polar, round, type Point } from "@/lib/certificate/themes/engrave";
import type { ThemeDrawing } from "@/lib/certificate/themes/types";

// Christmas Eve: a long-rayed star over pines in the snow, a glory of
// fine rays behind it, snow falling; a band of small snowflakes.

/** A star with four long points, the lowest longest, and four short ones between. */
function nightStar(x: number, y: number, k: number): Point[] {
  const reach = [18, 7, 15, 7, 24, 7, 15, 7];
  return Array.from({ length: 16 }, (_, i) => polar(x, y, (i % 2 === 0 ? reach[i / 2] : 2.8) * k, i * 22.5));
}

function snowflake(x: number, y: number, size: number, color: string, width: number): string {
  const arms = [0, 60, 120, 180, 240, 300].map((degrees) => {
    const [ax, ay] = polar(x, y, size, degrees);
    const [bx, by] = polar(x, y, size * 0.55, degrees);
    const [lx, ly] = polar(bx, by, size * 0.3, degrees - 45);
    const [rx, ry] = polar(bx, by, size * 0.3, degrees + 45);
    return `M${round(x)} ${round(y)}L${round(ax)} ${round(ay)}M${round(bx)} ${round(by)}L${round(lx)} ${round(ly)}M${round(bx)} ${round(by)}L${round(rx)} ${round(ry)}`;
  });
  return `<path d="${arms.join("")}" stroke="${color}" stroke-width="${round(width)}" stroke-linecap="round"/>`;
}

/** Falling snow, in medallion units. */
const SNOW: readonly Point[] = [
  [-62, -34], [-48, -12], [-70, 8], [-30, -50], [-40, 20], [-20, -22], [56, -40], [66, -10],
  [44, -58], [30, -24], [72, 18], [50, 6], [-56, 34], [18, -62], [-12, -68], [62, 36],
];

export const christmasEve: ThemeDrawing = {
  band: (frame) => {
    const { band, palette } = frame;
    const f = band / 24;
    const step = 20 * f;
    return alongBand(frame, step, (x, y, vertical) =>
      Math.floor((vertical ? y : x) / step) % 2 === 0
        ? `<circle cx="${round(x)}" cy="${round(y)}" r="${round(1.2 * f)}" fill="${palette.accent}"/>`
        : snowflake(x, y, 6.5 * f, palette.accent, 0.9 * f),
    );
  },

  emblem: ({ cx, cy, r, palette }) => {
    const k = r / 108;
    const ids = idSequence("christmas-eve-");
    const { accent, ink, bg } = palette;
    const box = { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r };
    const clip = ids();
    const star: Point = [cx, cy - 50 * k];

    // The glory: fine rays between the star's points.
    const glory: string[] = [];
    for (let degrees = 0; degrees < 360; degrees += 7.5) {
      if (degrees % 45 === 0) continue;
      const [x1, y1] = polar(star[0], star[1], 12 * k, degrees);
      const [x2, y2] = polar(star[0], star[1], (degrees % 15 === 0 ? 26 : 19) * k, degrees);
      glory.push(`M${round(x1)} ${round(y1)}L${round(x2)} ${round(y2)}`);
    }

    // The pines, the far ones first; each engraved, darker on its right.
    const pine = (x: number, base: number, height: number, width: number, tiers: number) => {
      const outline = pathOf(pinePoints(cx + x * k, cy + base * k, height * k, width * k, tiers));
      const shade = `M${round(cx + x * k)} ${round(cy - r)}L${round(cx + r)} ${round(cy - r)}L${round(cx + r)} ${round(cy + r)}L${round(cx + x * k)} ${round(cy + r)}Z`;
      const shadeClip = ids();
      return [
        `<path d="${outline}" fill="${bg}"/>`,
        hatch(ids, outline, { box, color: accent, angle: 65, spacing: 2.6 * k, width: 0.55 * k }),
        `<clipPath id="${shadeClip}"><path d="${shade}"/></clipPath>`,
        `<g clip-path="url(#${shadeClip})">${hatch(ids, outline, { box, color: accent, angle: -65, spacing: 2.6 * k, width: 0.55 * k })}</g>`,
        `<path d="${outline}" stroke="${ink}" stroke-width="${round(1.2 * k)}" stroke-linejoin="round" fill="none"/>`,
      ].join("");
    };

    const drift = `M${round(cx - r)} ${round(cy + 60 * k)}Q${round(cx - 42 * k)} ${round(cy + 50 * k)} ${round(cx)} ${round(cy + 57 * k)}T${round(cx + r)} ${round(cy + 54 * k)}L${round(cx + r)} ${round(cy + r)}L${round(cx - r)} ${round(cy + r)}Z`;
    const furrows = [66, 73, 80]
      .map((dy, i) => `M${round(cx - (60 - i * 12) * k)} ${round(cy + dy * k)}L${round(cx + (54 - i * 10) * k)} ${round(cy + dy * k)}`)
      .join("");

    return [
      medallion(cx, cy, r, accent, palette.faint),
      `<clipPath id="${clip}"><circle cx="${round(cx)}" cy="${round(cy)}" r="${round(r - 25 * k)}"/></clipPath>`,
      `<g clip-path="url(#${clip})">`,
      `<path d="${glory.join("")}" stroke="${accent}" stroke-width="${round(0.5 * k)}" stroke-linecap="round"/>`,
      `<circle cx="${round(star[0])}" cy="${round(star[1])}" r="${round(12 * k)}" fill="none" stroke="${accent}" stroke-width="${round(0.5 * k)}" stroke-dasharray="${round(1 * k)} ${round(2 * k)}"/>`,
      `<path d="${pathOf(nightStar(star[0], star[1], k))}" fill="${ink}"/>`,
      pine(-62, 58, 42, 30, 3),
      pine(62, 56, 46, 32, 3),
      pine(-34, 60, 58, 40, 4),
      pine(34, 58, 62, 42, 4),
      pine(0, 62, 72, 50, 5),
      `<path d="${drift}" fill="${bg}"/>`,
      `<path d="${drift}" stroke="${ink}" stroke-width="${round(1.3 * k)}" fill="none"/>`,
      `<path d="${furrows}" stroke="${accent}" stroke-width="${round(0.6 * k)}" stroke-dasharray="${round(6 * k)} ${round(4 * k)}"/>`,
      SNOW.map(([x, y], i) => `<circle cx="${round(cx + x * k)}" cy="${round(cy + y * k)}" r="${round((i % 3 === 0 ? 1.3 : 0.8) * k)}" fill="${ink}"/>`).join(""),
      snowflake(cx - 52 * k, cy - 50 * k, 4.5 * k, ink, 0.7 * k),
      snowflake(cx + 54 * k, cy - 22 * k, 3.5 * k, ink, 0.6 * k),
      `</g>`,
    ].join("");
  },
};
