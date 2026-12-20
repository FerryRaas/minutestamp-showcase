import { alongBand, ellipsePoints, hatch, idSequence, medallion, pathOf, rotate, round, sparkle, starPoints, type Point } from "@/lib/certificate/themes/engrave";
import type { ThemeDrawing } from "@/lib/certificate/themes/types";

// Eid al-Adha: an engraved ram with a curled horn standing on a line of
// grass; a band of small diamonds and dots.

/** A fleece outline: an ellipse whose rim is a run of outward arcs. */
function woolPath(cx: number, cy: number, rx: number, ry: number, count: number): string {
  const points = ellipsePoints(cx, cy, rx, ry, 0, count);
  let d = `M${round(points[0][0])} ${round(points[0][1])}`;
  for (let i = 1; i <= count; i += 1) {
    const [px, py] = points[i - 1];
    const [x, y] = points[i % count];
    const radius = Math.hypot(x - px, y - py) * 0.62;
    d += `A${round(radius)} ${round(radius)} 0 0 1 ${round(x)} ${round(y)}`;
  }
  return `${d}Z`;
}

export const eidAlAdha: ThemeDrawing = {
  band: (frame) => {
    const { band, palette } = frame;
    const f = band / 24;
    return alongBand(frame, 30 * f, (x, y, vertical) => {
      const diamond = starPoints(x, y, band * 0.3, band * 0.16, 2, vertical ? 90 : 0);
      const [dx, dy] = vertical ? [0, 15 * f] : [15 * f, 0];
      return `<path d="${pathOf(diamond)}" fill="${palette.accent}" fill-opacity="0.8"/><circle cx="${round(x + dx)}" cy="${round(y + dy)}" r="${round(1.5 * f)}" fill="${palette.accent}"/>`;
    });
  },

  emblem: ({ cx, cy: centreY, r, palette }) => {
    const k = r / 108;
    const ids = idSequence("eid-al-adha-");
    const cy = centreY - 6 * k;
    const box = { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r };
    const { accent, ink, bg } = palette;
    const parts: string[] = [medallion(cx, centreY, r, accent, palette.faint)];

    // Legs behind the body, tapering to small hooves.
    for (const leg of [-20, -7, 30, 43]) {
      const lx = cx + leg * k;
      parts.push(`<path d="${pathOf([[lx - 2.6 * k, cy + 20 * k], [lx + 2.6 * k, cy + 20 * k], [lx + 1.8 * k, cy + 48 * k], [lx - 1.8 * k, cy + 48 * k]])}" fill="${ink}"/>`);
      parts.push(`<rect x="${round(lx - 2.6 * k)}" y="${round(cy + 47 * k)}" width="${round(5.2 * k)}" height="${round(4 * k)}" rx="${round(k)}" fill="${ink}"/>`);
    }
    parts.push(`<path d="M${round(cx - 52 * k)} ${round(cy + 52 * k)}L${round(cx + 60 * k)} ${round(cy + 52 * k)}" stroke="${accent}" stroke-width="${round(k)}"/>`);
    for (const tuft of [-44, -30, 12, 54]) {
      const gx = cx + tuft * k;
      const gy = cy + 52 * k;
      parts.push(`<path d="M${round(gx)} ${round(gy)}l${round(-2 * k)} ${round(-5 * k)}M${round(gx)} ${round(gy)}l${round(k)} ${round(-6 * k)}M${round(gx)} ${round(gy)}l${round(3 * k)} ${round(-4 * k)}" stroke="${accent}" stroke-width="${round(0.8 * k)}"/>`);
    }

    // Body: hatched fleece with a finer rim inside, and a tail.
    const wool = woolPath(cx + 12 * k, cy + 2 * k, 48 * k, 28 * k, 18);
    parts.push(`<path d="${wool}" fill="${bg}"/>`, hatch(ids, wool, { box, color: accent, angle: 45, spacing: 3.6 * k, width: 0.8 * k, outline: 1.6 * k }));
    parts.push(`<path d="${woolPath(cx + 12 * k, cy + 2 * k, 40 * k, 21 * k, 15)}" stroke="${accent}" stroke-width="${round(0.7 * k)}" fill="none"/>`);
    parts.push(hatch(ids, woolPath(cx + 62 * k, cy - 4 * k, 7 * k, 9 * k, 6), { box, color: accent, angle: 45, spacing: 3 * k, width: 0.7 * k, outline: 1.2 * k }));

    // Ear, drooping back behind the head.
    const ear = pathOf(ellipsePoints(cx - 24 * k, cy - 6 * k, 10 * k, 4 * k, 31.5));
    parts.push(`<path d="${ear}" fill="${bg}"/>`, hatch(ids, ear, { box, color: ink, angle: 0, spacing: 1.8 * k, width: 0.6 * k, outline: 1.1 * k }));

    // Head: an egg narrowing to the muzzle, tilted down and forward.
    const hx = cx - 44 * k;
    const hy = cy - 8 * k;
    const head = Array.from({ length: 120 }, (_, i): Point => {
      const t = (2 * Math.PI * i) / 120;
      return rotate([hx + 12.5 * k * Math.cos(t) * (1 - 0.32 * Math.sin(t)), hy + 21 * k * Math.sin(t)], [hx, hy], 40);
    });
    parts.push(`<path d="${pathOf(head)}" fill="${bg}"/>`, hatch(ids, pathOf(head), { box, color: ink, angle: -45, spacing: 1.9 * k, width: 0.8 * k, outline: 1.5 * k }));
    parts.push(`<circle cx="${round(hx + 3 * k)}" cy="${round(hy - 8 * k)}" r="${round(2.1 * k)}" fill="${bg}"/>`);

    // A ram's horn curling from the crown, back and round below the ear.
    const turns = 2 * Math.PI * 0.95;
    const horn: Point[] = [];
    for (let t = 0; t <= turns; t += 0.06) {
      const radius = (12 - (t / turns) * 7) * k;
      horn.push([cx - 34 * k + radius * Math.cos(t - Math.PI * 0.95), cy - 16 * k + radius * Math.sin(t - Math.PI * 0.95)]);
    }
    parts.push(`<path d="${pathOf(horn, false)}" stroke="${ink}" stroke-width="${round(5 * k)}" fill="none" stroke-linecap="round"/>`);
    parts.push(`<path d="${pathOf(horn, false)}" stroke="${bg}" stroke-width="${round(k)}" stroke-dasharray="${round(1.5 * k)} ${round(2.5 * k)}" fill="none"/>`);
    parts.push(sparkle(cx - 56 * k, cy - 46 * k, 4 * k, accent), sparkle(cx + 50 * k, cy - 44 * k, 5 * k, ink));
    return parts.join("");
  },
};
