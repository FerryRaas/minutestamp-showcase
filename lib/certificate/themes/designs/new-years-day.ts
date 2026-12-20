import { alongBand, idSequence, medallion, polar, round } from "@/lib/certificate/themes/engrave";
import type { ThemeDrawing } from "@/lib/certificate/themes/types";

// New Year's Day: the first sun rising over the sea, engraved in
// horizontal rules, its rays fanned above and its light laid on the water, two gulls
// crossing; a band of small suns.

export const newYearsDay: ThemeDrawing = {
  band: (frame) => {
    const { band, palette } = frame;
    const f = band / 24;
    return alongBand(frame, 34 * f, (x, y) => {
      const rays = Array.from({ length: 8 }, (_, i) => {
        const [x1, y1] = polar(x, y, 4.4 * f, i * 45);
        const [x2, y2] = polar(x, y, (i % 2 === 0 ? 8.5 : 6.6) * f, i * 45);
        return `M${round(x1)} ${round(y1)}L${round(x2)} ${round(y2)}`;
      }).join("");
      return `<circle cx="${round(x)}" cy="${round(y)}" r="${round(2.6 * f)}" fill="${palette.accent}"/><path d="${rays}" stroke="${palette.accent}" stroke-width="${round(1.1 * f)}" stroke-linecap="round"/>`;
    });
  },

  emblem: ({ cx, cy, r, palette }) => {
    const k = r / 108;
    const ids = idSequence("new-years-day-");
    const { accent, ink, bg } = palette;
    const horizon = cy + 16 * k;
    const sun = 30 * k;
    const clip = ids();
    const line = (x1: number, y1: number, x2: number, y2: number) => `M${round(x1)} ${round(y1)}L${round(x2)} ${round(y2)}`;

    // The sun: horizontal rules, heavier towards the horizon, under a fine outline.
    const rules: string[] = [];
    for (let depth = sun - 1.5 * k; depth > 0; depth -= 3 * k) {
      const half = Math.sqrt(sun ** 2 - depth ** 2);
      const weight = 0.6 + 1.4 * (1 - depth / sun);
      rules.push(`<path d="${line(cx - half, horizon - depth, cx + half, horizon - depth)}" stroke="${accent}" stroke-width="${round(weight * k)}"/>`);
    }
    const [lx, ly] = polar(cx, horizon, sun, -90);
    const [rx, ry] = polar(cx, horizon, sun, 90);
    const outline = `<path d="M${round(lx)} ${round(ly)}A${round(sun)} ${round(sun)} 0 0 1 ${round(rx)} ${round(ry)}" stroke="${ink}" stroke-width="${round(1.4 * k)}" fill="none"/>`;

    // Rays fanned above the horizon, long and short in turn, dots between.
    const rays: string[] = [];
    const dots: string[] = [];
    for (let degrees = -80, i = 0; degrees <= 80; degrees += 10, i += 1) {
      const [x1, y1] = polar(cx, horizon, sun + 7 * k, degrees);
      const [x2, y2] = polar(cx, horizon, sun + (i % 2 === 0 ? 34 : 22) * k, degrees);
      rays.push(line(x1, y1, x2, y2));
      if (degrees < 80) {
        const [dx, dy] = polar(cx, horizon, sun + 14 * k, degrees + 5);
        dots.push(`<circle cx="${round(dx)}" cy="${round(dy)}" r="${round(0.9 * k)}" fill="${accent}"/>`);
      }
    }

    // The sea: the sun's path of light in shortening strokes, and the swell either side.
    const glitter: string[] = [];
    for (let i = 0; i < 8; i += 1) {
      const y = horizon + (4 + i * 5.5) * k;
      const half = (26 - i * 2.6) * k;
      const gap = (3 + i) * k;
      glitter.push(`<path d="${line(cx - half, y, cx - gap / 2, y)}${line(cx + gap / 2, y, cx + half, y)}" stroke="${accent}" stroke-width="${round((1.8 - i * 0.13) * k)}" stroke-linecap="round"/>`);
    }
    const swell = [8, 18, 29, 41, 54]
      .map((dy, i) => `<path d="${line(cx - 84 * k, horizon + dy * k, cx + 84 * k, horizon + dy * k)}" stroke="${ink}" stroke-width="${round(0.6 * k)}" stroke-dasharray="${round((10 + i * 4) * k)} ${round((7 + i * 3) * k)}" stroke-dashoffset="${round(i * 9 * k)}"/>`)
      .join("");
    const gull = (x: number, y: number, s: number) =>
      `M${round(cx + (x - 4.5 * s) * k)} ${round(cy + y * k)}Q${round(cx + (x - 2.2 * s) * k)} ${round(cy + (y - 2.8 * s) * k)} ${round(cx + x * k)} ${round(cy + y * k)}Q${round(cx + (x + 2.2 * s) * k)} ${round(cy + (y - 2.8 * s) * k)} ${round(cx + (x + 4.5 * s) * k)} ${round(cy + y * k)}`;

    return [
      medallion(cx, cy, r, accent, palette.faint),
      `<clipPath id="${clip}"><circle cx="${round(cx)}" cy="${round(cy)}" r="${round(r - 25 * k)}"/></clipPath>`,
      `<g clip-path="url(#${clip})">`,
      `<path d="${rays.join("")}" stroke="${accent}" stroke-width="${round(1.1 * k)}" stroke-linecap="round"/>`,
      dots.join(""),
      ...rules,
      outline,
      `<rect x="${round(cx - r)}" y="${round(horizon)}" width="${round(2 * r)}" height="${round(r)}" fill="${bg}"/>`,
      swell,
      ...glitter,
      `<path d="${line(cx - r, horizon, cx + r, horizon)}" stroke="${ink}" stroke-width="${round(1.5 * k)}"/>`,
      `</g>`,
      `<path d="${gull(-44, -30, 1.1)}${gull(-30, -40, 0.8)}" stroke="${ink}" stroke-width="${round(1.1 * k)}" stroke-linecap="round" fill="none"/>`,
    ].join("");
  },
};
