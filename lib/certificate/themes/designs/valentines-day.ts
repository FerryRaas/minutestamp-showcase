import { alongBand, hatch, heartPoints, idSequence, medallion, pathOf, round } from "@/lib/certificate/themes/engrave";
import type { ThemeDrawing } from "@/lib/certificate/themes/types";

// Valentine's Day: two hearts leaning together, one engraved in hatching,
// one in outline with a smaller engraved heart inside; a band of small hearts.

export const valentinesDay: ThemeDrawing = {
  band: (frame) => {
    const f = frame.band / 24;
    return alongBand(frame, 38 * f, (x, y) => `<path d="${pathOf(heartPoints(x, y, frame.band * 0.62, 0, 36))}" fill="${frame.palette.accent}" fill-opacity="0.75"/>`);
  },

  emblem: ({ cx, cy, r, palette }) => {
    const k = r / 108;
    const ids = idSequence("valentine-");
    const box = { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r };
    const left = heartPoints(cx - 20 * k, cy + 4 * k, 92 * k, -12.6);
    const right = heartPoints(cx + 20 * k, cy + 4 * k, 92 * k, 12.6);
    const inner = heartPoints(cx + 20 * k, cy + 4 * k, 58 * k, 12.6);
    return [
      medallion(cx, cy, r, palette.accent, palette.faint),
      hatch(ids, pathOf(left), { box, color: palette.accent, angle: 45, spacing: 5 * k, width: 0.9 * k, outline: 1.4 * k }),
      `<path d="${pathOf(right)}" stroke="${palette.ink}" stroke-width="${round(1.6 * k)}" fill="none"/>`,
      hatch(ids, pathOf(inner), { box, color: palette.ink, angle: -45, spacing: 7 * k, width: 0.6 * k, outline: 0.8 * k }),
    ].join("");
  },
};
