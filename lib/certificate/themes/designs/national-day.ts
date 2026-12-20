import { laurelWreath } from "@/lib/certificate/themes/designs/wedding";
import { hatch, idSequence, medallion, pathOf, polar, round, sparkle, starPoints } from "@/lib/certificate/themes/engrave";
import { penFor, type NationalSymbol } from "@/lib/certificate/themes/designs/national/kit";
import type { ThemeDrawing } from "@/lib/certificate/themes/types";

// A national day: one design for every country, since the day itself is
// named in the label. A laurel wreath about a star, and a band striped in the country's
// flag colours (design/flag-colours.css). No flag is drawn: the stripes are the colours
// only, in the order they cover the flag.

export const nationalDay: ThemeDrawing = {
  band: ({ width, height, inset, band, palette }) => {
    const f = band / 24;
    const colours = palette.stripes ?? [palette.accent];
    const stripe = 26 * f;
    const gap = 3.5 * f;
    const margin = band * 0.19;
    const thickness = band - 2 * margin;
    const parts: string[] = [];
    // The stripes run on round the frame, each side taking up where the last left off, so
    // the corners are never two colours at once. Each keeps clear of the frame's rules.
    const lay = (from: number, to: number, place: (at: number, length: number) => string) => {
      for (let at = from, i = 0; at < to; at += stripe, i += 1) {
        const length = Math.min(stripe - gap, to - at);
        if (length > 0) parts.push(`<path d="${place(at, length)}" fill="${colours[i % colours.length]}"/>`);
      }
    };
    const across = (y: number) => (at: number, length: number) =>
      pathOf([[at, y], [at + length, y], [at + length, y + thickness], [at, y + thickness]]);
    const down = (x: number) => (at: number, length: number) =>
      pathOf([[x, at], [x + thickness, at], [x + thickness, at + length], [x, at + length]]);
    lay(inset, width - inset, across(inset + margin));
    lay(inset, width - inset, across(height - inset - band + margin));
    lay(inset + band, height - inset - band, down(inset + margin));
    lay(inset + band, height - inset - band, down(width - inset - band + margin));
    const rule = (x: number, y: number, w: number, h: number) => `<rect x="${round(x)}" y="${round(y)}" width="${round(w)}" height="${round(h)}" fill="${palette.accent}" fill-opacity="0.65"/>`;
    const hair = 0.7 * f;
    for (const y of [inset + margin * 0.45, inset + band - margin * 0.45 - hair, height - inset - band + margin * 0.45, height - inset - margin * 0.45 - hair]) {
      parts.push(rule(inset, y, width - 2 * inset, hair));
    }
    for (const x of [inset + margin * 0.45, inset + band - margin * 0.45 - hair, width - inset - band + margin * 0.45, width - inset - margin * 0.45 - hair]) {
      parts.push(rule(x, inset, hair, height - 2 * inset));
    }
    return parts.join("");
  },

  emblem: ({ cx, cy, r, palette }) => {
    const k = r / 108;
    const ids = idSequence("national-");
    const { accent, ink } = palette;
    const box = { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r };
    const star = pathOf(starPoints(cx, cy - 4 * k, 34 * k, 14 * k, 5));
    const rays = Array.from({ length: 10 }, (_, i) => {
      const [x1, y1] = polar(cx, cy - 4 * k, 38 * k, 18 + i * 36);
      const [x2, y2] = polar(cx, cy - 4 * k, 44 * k, 18 + i * 36);
      return `M${round(x1)} ${round(y1)}L${round(x2)} ${round(y2)}`;
    }).join("");

    return [
      medallion(cx, cy, r, accent, palette.faint),
      laurelWreath(ids, { cx, cy: cy + 2 * k, radius: 64 * k, reach: 38, leaves: 9, size: 6.6 * k, palette, k }),
      `<path d="${rays}" stroke="${accent}" stroke-width="${round(1 * k)}" stroke-linecap="round" fill="none"/>`,
      hatch(ids, star, { box, color: ink, angle: -45, spacing: 3 * k, width: 0.7 * k, outline: 1.5 * k }),
      sparkle(cx, cy - 52 * k, 3.4 * k, accent),
    ].join("");
  },
};

/**
 * A country's own design: the national day's band in its flag colours, and in the
 * medallion its symbol in place of the star; the template itself where it has none yet.
 */
export function nationalDayWith(symbol: NationalSymbol | null): ThemeDrawing {
  if (symbol === null) return nationalDay;
  return {
    band: nationalDay.band,
    emblem: (spec) => [medallion(spec.cx, spec.cy, spec.r, spec.palette.accent, spec.palette.faint), symbol(penFor(spec, "national-symbol-"))].join(""),
  };
}
