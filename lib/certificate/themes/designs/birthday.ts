import { hatch, idSequence, medallion, pathOf, polar, rotate, round, type Point } from "@/lib/certificate/themes/engrave";
import type { ThemeDrawing } from "@/lib/certificate/themes/types";

// A birthday: a two-tier cake on a stand, iced and piped, five lit
// candles on top, confetti in the air; a band of bunting.

export const birthday: ThemeDrawing = {
  band: ({ width, height, inset, band, palette }) => {
    const f = band / 24;
    const middle = inset + band / 2;
    const step = 20 * f;
    const flags: string[] = [];
    const strings: string[] = [];
    // Pennants hang inward from a cord along the middle of each run.
    const run = (from: number, to: number, place: (s: number, depth: number) => Point) => {
      const [sx, sy] = place(from, -4 * f);
      const [ex, ey] = place(to, -4 * f);
      strings.push(`M${round(sx)} ${round(sy)}L${round(ex)} ${round(ey)}`);
      for (let s = from + step / 2; s + step / 2 <= to; s += step) {
        flags.push(pathOf([place(s - 5 * f, -4 * f), place(s + 5 * f, -4 * f), place(s, 7 * f)]));
      }
    };
    const [left, right, top, bottom] = [inset + band, width - inset - band, inset + band, height - inset - band];
    run(left, right, (s, d) => [s, middle + d]);
    run(left, right, (s, d) => [s, height - middle - d]);
    run(top, bottom, (s, d) => [middle + d, s]);
    run(top, bottom, (s, d) => [width - middle - d, s]);
    return `<path d="${strings.join("")}" stroke="${palette.accent}" stroke-width="${round(0.7 * f)}"/><path d="${flags.join("")}" fill="${palette.accent}" fill-opacity="0.85"/>`;
  },

  emblem: ({ cx, cy, r, palette }) => {
    const k = r / 108;
    const ids = idSequence("birthday-");
    const { accent, ink, bg } = palette;
    const box = { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r };
    const X = (x: number) => round(cx + x * k);
    const Y = (y: number) => round(cy + y * k);
    const stroke = (color: string, width: number) => `stroke="${color}" stroke-width="${round(width * k)}" stroke-linecap="round" stroke-linejoin="round" fill="none"`;

    // A tier: its body engraved in upright rules, its icing dripping over the top edge.
    const tier = (left: number, right: number, top: number, bottom: number, drips: number) => {
      const body = `M${X(left)} ${Y(top)}L${X(right)} ${Y(top)}L${X(right)} ${Y(bottom)}L${X(left)} ${Y(bottom)}Z`;
      const span = (right - left) / drips;
      let icing = `M${X(left - 1.5)} ${Y(top - 3)}L${X(right + 1.5)} ${Y(top - 3)}L${X(right + 1.5)} ${Y(top + 4)}`;
      for (let i = drips - 1; i >= 0; i -= 1) {
        const [a, b] = [left + span * i, left + span * (i + 1)];
        const depth = 4 + ((i * 5) % 4) * 1.6;
        icing += `L${X(b)} ${Y(top + 4)}Q${X((a + b) / 2)} ${Y(top + 4 + depth * 2)} ${X(a)} ${Y(top + 4)}`;
      }
      icing += `L${X(left - 1.5)} ${Y(top + 4)}Z`;
      const piping = Array.from({ length: Math.round((right - left) / 5) + 1 }, (_, i) => `<circle cx="${X(left + i * 5)}" cy="${Y(bottom - 1.5)}" r="${round(1.6 * k)}" fill="${bg}" stroke="${ink}" stroke-width="${round(0.7 * k)}"/>`).join("");
      return [
        `<path d="${body}" fill="${bg}"/>`,
        hatch(ids, body, { box, color: accent, angle: 90, spacing: 2.6 * k, width: 0.6 * k }),
        `<path d="${body}" ${stroke(ink, 1.3)}/>`,
        `<path d="${icing}" fill="${bg}" stroke="${ink}" stroke-width="${round(1.1 * k)}" stroke-linejoin="round"/>`,
        piping,
      ].join("");
    };

    // Candles: striped, each with a flame and a faint glow.
    const candle = (x: number) => {
      const body = `M${X(x - 2.2)} ${Y(-28)}L${X(x + 2.2)} ${Y(-28)}L${X(x + 2.2)} ${Y(-8)}L${X(x - 2.2)} ${Y(-8)}Z`;
      const flame = `M${X(x)} ${Y(-43)}C${X(x + 1)} ${Y(-39)} ${X(x + 3.4)} ${Y(-36)} ${X(x + 2.6)} ${Y(-33)}C${X(x + 2)} ${Y(-30.5)} ${X(x - 2)} ${Y(-30.5)} ${X(x - 2.6)} ${Y(-33)}C${X(x - 3.4)} ${Y(-36)} ${X(x - 1)} ${Y(-39)} ${X(x)} ${Y(-43)}Z`;
      const glow = Array.from({ length: 8 }, (_, i) => {
        const [x1, y1] = polar(cx + x * k, cy - 35 * k, 6 * k, i * 45);
        const [x2, y2] = polar(cx + x * k, cy - 35 * k, 8.5 * k, i * 45);
        return `M${round(x1)} ${round(y1)}L${round(x2)} ${round(y2)}`;
      }).join("");
      return [
        `<path d="${body}" fill="${bg}"/>`,
        hatch(ids, body, { box, color: ink, angle: -50, spacing: 2.4 * k, width: 1 * k }),
        `<path d="${body}" ${stroke(ink, 0.9)}/>`,
        `<path d="M${X(x)} ${Y(-28)}L${X(x)} ${Y(-30.5)}" ${stroke(ink, 0.8)}/>`,
        `<path d="${glow}" ${stroke(accent, 0.5)}/>`,
        `<path d="${flame}" fill="${accent}"/>`,
        `<path d="M${X(x)} ${Y(-37)}Q${X(x + 1.2)} ${Y(-34)} ${X(x)} ${Y(-32.2)}Q${X(x - 1.2)} ${Y(-34)} ${X(x)} ${Y(-37)}Z" fill="${bg}"/>`,
      ].join("");
    };

    const stand = `M${X(-50)} ${Y(49)}L${X(50)} ${Y(49)}L${X(46)} ${Y(53)}L${X(-46)} ${Y(53)}Z`;
    const foot = `M${X(-6)} ${Y(53)}L${X(6)} ${Y(53)}L${X(8)} ${Y(62)}Q${X(18)} ${Y(64)} ${X(20)} ${Y(68)}L${X(-20)} ${Y(68)}Q${X(-18)} ${Y(64)} ${X(-8)} ${Y(62)}Z`;
    const confetti = [[-56, -40, 20], [-44, -58, -35], [52, -46, 60], [62, -18, -15], [-64, -10, 40], [40, -64, 10], [-30, -46, 75], [58, 14, -50]]
      .map(([x, y, degrees], i) => {
        const at: Point = [cx + x * k, cy + y * k];
        if (i % 3 === 2) return `<circle cx="${round(at[0])}" cy="${round(at[1])}" r="${round(1.6 * k)}" fill="${ink}"/>`;
        const piece = [[-3, -1.2], [3, -1.2], [3, 1.2], [-3, 1.2]].map(([px, py]): Point => rotate([at[0] + px * k, at[1] + py * k], at, degrees));
        return `<path d="${pathOf(piece)}" fill="${i % 2 === 0 ? accent : ink}"/>`;
      })
      .join("");

    return [
      medallion(cx, cy, r, accent, palette.faint),
      confetti,
      `<path d="${foot}" fill="${bg}"/>`,
      hatch(ids, foot, { box, color: ink, angle: 90, spacing: 1.8 * k, width: 0.5 * k, outline: 1.1 * k }),
      tier(-42, 42, 20, 48, 7),
      tier(-28, 28, -6, 20, 5),
      `<path d="${stand}" fill="${bg}" stroke="${ink}" stroke-width="${round(1.2 * k)}" stroke-linejoin="round"/>`,
      ...[-16, -8, 0, 8, 16].map(candle),
    ].join("");
  },
};
