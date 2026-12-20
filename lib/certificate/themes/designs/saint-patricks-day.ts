import { hatch, heartPoints, idSequence, medallion, pathOf, polar, round, type Point } from "@/lib/certificate/themes/engrave";
import type { ThemeDrawing } from "@/lib/certificate/themes/types";

// Saint Patrick's Day: a shamrock within a ring of Celtic plait, and a
// band of the same plait, two cords passing over and under in turn.

/**
 * Two cords plaited along a run: `place(s, offset)` maps a distance along the run and an
 * offset across it to the page. Each cord is drawn whole, then the one on top at each
 * crossing is drawn again over a gap the colour of the ground.
 */
function plait(
  place: (s: number, offset: number) => Point,
  { length, period, amplitude, color, ground, width }: { length: number; period: number; amplitude: number; color: string; ground: string; width: number },
): string {
  const samples = Math.max(8, Math.ceil(length / (period / 16)));
  const cord = (sign: 1 | -1, from = 0, to = length) => {
    const count = Math.max(2, Math.ceil((samples * (to - from)) / length));
    return Array.from({ length: count + 1 }, (_, i) => {
      const s = from + ((to - from) * i) / count;
      const [x, y] = place(s, sign * amplitude * Math.sin((2 * Math.PI * s) / period));
      return `${i === 0 ? "M" : "L"}${round(x)} ${round(y)}`;
    }).join("");
  };
  const tops: string[] = [];
  for (let crossing = 0, s = 0; s <= length; crossing += 1, s += period / 2) {
    tops.push(cord(crossing % 2 === 0 ? 1 : -1, Math.max(0, s - period / 6), Math.min(length, s + period / 6)));
  }
  const line = (w: number, c: string) => `stroke="${c}" stroke-width="${round(w)}" stroke-linecap="butt" fill="none"`;
  return [
    `<path d="${cord(1)}${cord(-1)}" ${line(width, color)}/>`,
    `<path d="${tops.join("")}" ${line(width * 2.6, ground)}/>`,
    `<path d="${tops.join("")}" ${line(width, color)}/>`,
  ].join("");
}

export const saintPatricksDay: ThemeDrawing = {
  band: ({ width, height, inset, band, palette }) => {
    const f = band / 24;
    const middle = inset + band / 2;
    const period = 22 * f;
    const options = { period, amplitude: 4.2 * f, color: palette.accent, ground: palette.bg, width: 1.4 * f };
    // Each run holds whole twists and stops short of the corners, where a ring ties it off.
    const start = inset + band;
    const whole = (span: number) => Math.floor(span / period) * period;
    const across = whole(width - 2 * start);
    const down = whole(height - 2 * start);
    const [left, top] = [(width - across) / 2, (height - down) / 2];
    const knot = (x: number, y: number) => `<circle cx="${round(x)}" cy="${round(y)}" r="${round(4.2 * f)}" fill="none" stroke="${palette.accent}" stroke-width="${round(1.4 * f)}"/>`;
    return [
      plait((s, o) => [left + s, middle + o], { ...options, length: across }),
      plait((s, o) => [left + s, height - middle + o], { ...options, length: across }),
      plait((s, o) => [middle + o, top + s], { ...options, length: down }),
      plait((s, o) => [width - middle + o, top + s], { ...options, length: down }),
      knot(middle, middle),
      knot(width - middle, middle),
      knot(middle, height - middle),
      knot(width - middle, height - middle),
    ].join("");
  },

  emblem: ({ cx, cy, r, palette }) => {
    const k = r / 108;
    const ids = idSequence("saint-patrick-");
    const { accent, ink, bg } = palette;
    const box = { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r };
    const stroke = (color: string, width: number) => `stroke="${color}" stroke-width="${round(width * k)}" stroke-linecap="round" stroke-linejoin="round" fill="none"`;

    // The ring of plait, in polar terms.
    const ringRadius = 72 * k;
    const ring = plait((s, o) => polar(cx, cy, ringRadius + o, (s / (2 * Math.PI * ringRadius)) * 360), {
      length: 2 * Math.PI * ringRadius,
      period: (2 * Math.PI * ringRadius) / 14,
      amplitude: 3.6 * k,
      color: accent,
      ground: bg,
      width: 1.2 * k,
    });

    // Three heart-shaped leaves meeting at the centre, each with its crease and a paler
    // chevron; the stem curves away below.
    const [sx, sy] = [cx - 2 * k, cy - 6 * k];
    const size = 50 * k;
    const reach = size * 0.573;
    const leaves = [0, 120, 240].map((degrees) => {
      const [lx, ly] = polar(sx, sy, reach, degrees);
      const outline = pathOf(heartPoints(lx, ly, size, degrees, 96));
      const [tx, ty] = polar(sx, sy, reach * 1.75, degrees);
      const chevron = [-1, 1]
        .map((side) => {
          const [ax, ay] = polar(sx, sy, reach * 0.9, degrees);
          const [bx, by] = polar(ax, ay, size * 0.24, degrees + side * 58);
          return `M${round(ax)} ${round(ay)}L${round(bx)} ${round(by)}`;
        })
        .join("");
      return [
        `<path d="${outline}" fill="${bg}"/>`,
        hatch(ids, outline, { box, color: accent, angle: degrees + 35, spacing: 2.3 * k, width: 0.7 * k }),
        `<path d="${chevron}" ${stroke(bg, 2.6)}/>`,
        `<path d="M${round(sx)} ${round(sy)}L${round(tx)} ${round(ty)}" ${stroke(ink, 0.8)}/>`,
        `<path d="${outline}" ${stroke(ink, 1.4)}/>`,
      ].join("");
    });
    const stem = `M${round(sx)} ${round(sy)}C${round(sx + 3 * k)} ${round(sy + 20 * k)} ${round(sx + 14 * k)} ${round(sy + 38 * k)} ${round(sx + 26 * k)} ${round(sy + 52 * k)}`;

    return [
      medallion(cx, cy, r, accent, palette.faint),
      ring,
      `<path d="${stem}" ${stroke(ink, 3)}/>`,
      `<path d="${stem}" ${stroke(bg, 1)}/>`,
      ...leaves,
      `<circle cx="${round(sx)}" cy="${round(sy)}" r="${round(2 * k)}" fill="${ink}"/>`,
    ].join("");
  },
};
