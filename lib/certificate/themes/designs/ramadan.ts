import { alongBand, crescentPoints, hatch, idSequence, medallion, pathOf, ring, round, sparkle, type Point } from "@/lib/certificate/themes/engrave";
import type { ThemeDrawing } from "@/lib/certificate/themes/types";

// Ramadan: an engraved crescent and a hanging lantern; a band of small
// crescents and dots.

/** An engraved crescent: hatched body, outer outline, a finer inner outline. */
export function engravedCrescent(
  ids: () => string,
  { cx, cy, r, bite, biteR, color, spacing, k }: { cx: number; cy: number; r: number; bite: Point; biteR: number; color: string; spacing: number; k: number },
): string {
  const box = { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r };
  return [
    hatch(ids, pathOf(crescentPoints(cx, cy, r, bite, biteR)), { box, color, angle: 45, spacing, width: 0.8 * k, outline: 1.8 * k }),
    `<path d="${pathOf(crescentPoints(cx, cy, r - 5 * k, bite, biteR + 5 * k))}" stroke="${color}" stroke-width="${round(0.8 * k)}" fill="none"/>`,
  ].join("");
}

export const ramadan: ThemeDrawing = {
  band: (frame) => {
    const { band, palette } = frame;
    const f = band / 24;
    return alongBand(frame, 34 * f, (x, y, vertical) => {
      const r = band * 0.24;
      const moon = `<path d="${pathOf(crescentPoints(x, y, r, [x + r * 0.45, y - r * 0.3], r * 0.8, 72))}" fill="${palette.accent}" fill-opacity="0.85"/>`;
      const [dx, dy] = vertical ? [0, 17 * f] : [17 * f, 0];
      return `${moon}<circle cx="${round(x + dx)}" cy="${round(y + dy)}" r="${round(1.3 * f)}" fill="${palette.accent}"/>`;
    });
  },

  emblem: ({ cx, cy, r, palette }) => {
    const k = r / 108;
    const ids = idSequence("ramadan-");
    const x = cx + 40 * k;
    const top = cy - 34 * k;
    const at = (dx: number, dy: number): Point => [x + dx * k, top + dy * k];
    const body = [at(-9, 10), at(9, 10), at(16, 28), at(16, 54), at(9, 68), at(-9, 68), at(-16, 54), at(-16, 28)];
    const cap = [at(-12, 10), at(12, 10), at(5, 0), at(-5, 0)];
    const foot = [at(-9, 68), at(9, 68), at(0, 80)];
    const pane = [at(-7, 16), at(7, 16), at(11, 30), at(11, 52), at(7, 62), at(-7, 62), at(-11, 52), at(-11, 30)];
    const box = { x: x - 20 * k, y: top - 10 * k, width: 40 * k, height: 100 * k };
    return [
      medallion(cx, cy, r, palette.accent, palette.faint),
      engravedCrescent(ids, { cx: cx - 28 * k, cy: cy + 8 * k, r: 52 * k, bite: [cx - 6 * k, cy - 12 * k], biteR: 45 * k, color: palette.accent, spacing: 3.4 * k, k }),
      `<path d="M${round(x)} ${round(cy - 74 * k)}L${round(x)} ${round(top - 6 * k)}" stroke="${palette.ink}" stroke-width="${round(k)}" stroke-dasharray="${round(2 * k)} ${round(2 * k)}"/>`,
      ring(x, top - 3 * k, 3 * k, palette.ink, 1.2 * k),
      `<path d="${pathOf(body)}" stroke="${palette.ink}" stroke-width="${round(1.6 * k)}" fill="none"/>`,
      hatch(ids, pathOf(pane), { box, color: palette.accent, angle: 0, spacing: 2.2 * k, width: 0.6 * k, outline: 0.9 * k }),
      `<path d="M${round(x)} ${round(top + 16 * k)}L${round(x)} ${round(top + 62 * k)}M${round(x - 11 * k)} ${round(top + 41 * k)}L${round(x + 11 * k)} ${round(top + 41 * k)}" stroke="${palette.ink}" stroke-width="${round(0.9 * k)}"/>`,
      hatch(ids, pathOf(cap), { box, color: palette.ink, angle: 90, spacing: 2 * k, width: 0.6 * k, outline: 1.2 * k }),
      hatch(ids, pathOf(foot), { box, color: palette.ink, angle: 90, spacing: 2 * k, width: 0.6 * k, outline: 1.2 * k }),
      sparkle(cx - 50 * k, cy - 46 * k, 5 * k, palette.ink),
      sparkle(cx - 8 * k, cy - 64 * k, 3.5 * k, palette.accent),
      sparkle(cx + 62 * k, cy + 30 * k, 3 * k, palette.ink),
    ].join("");
  },
};
