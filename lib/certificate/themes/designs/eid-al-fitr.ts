import { engravedCrescent } from "@/lib/certificate/themes/designs/ramadan";
import { alongBand, hatch, idSequence, medallion, pathOf, round, sparkle, starPoints } from "@/lib/certificate/themes/engrave";
import type { ThemeDrawing } from "@/lib/certificate/themes/types";

// Eid al-Fitr: an engraved crescent and an eight-pointed star; a band of
// small eight-pointed stars and dots.

export const eidAlFitr: ThemeDrawing = {
  band: (frame) => {
    const { band, palette } = frame;
    const f = band / 24;
    return alongBand(frame, 32 * f, (x, y, vertical) => {
      const [dx, dy] = vertical ? [0, 16 * f] : [16 * f, 0];
      return `<path d="${pathOf(starPoints(x, y, band * 0.3, band * 0.15, 8))}" fill="${palette.accent}" fill-opacity="0.85"/><circle cx="${round(x + dx)}" cy="${round(y + dy)}" r="${round(1.4 * f)}" fill="${palette.accent}"/>`;
    });
  },

  emblem: ({ cx, cy, r, palette }) => {
    const k = r / 108;
    const ids = idSequence("eid-al-fitr-");
    const box = { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r };
    return [
      medallion(cx, cy, r, palette.accent, palette.faint),
      engravedCrescent(ids, { cx: cx - 10 * k, cy: cy + 4 * k, r: 64 * k, bite: [cx + 16 * k, cy - 14 * k], biteR: 55 * k, color: palette.accent, spacing: 3.6 * k, k }),
      hatch(ids, pathOf(starPoints(cx + 30 * k, cy - 10 * k, 19 * k, 8 * k, 8)), { box, color: palette.ink, angle: -45, spacing: 2.6 * k, width: 0.6 * k, outline: 1.2 * k }),
      sparkle(cx + 56 * k, cy + 16 * k, 4.5 * k, palette.ink),
      sparkle(cx + 8 * k, cy - 52 * k, 4 * k, palette.accent),
      sparkle(cx + 58 * k, cy - 34 * k, 3 * k, palette.accent),
    ].join("");
  },
};
