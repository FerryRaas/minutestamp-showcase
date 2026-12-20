import { alongBand, ellipsePoints, hatch, idSequence, medallion, pathOf, round, sparkle, type Point } from "@/lib/certificate/themes/engrave";
import type { ThemeDrawing } from "@/lib/certificate/themes/types";

// An engagement: a solitaire ring standing on its band, its stone cut
// in facets and held in four claws, glints about it; a band of small stones.

export const engagement: ThemeDrawing = {
  band: (frame) => {
    const { band, palette } = frame;
    const f = band / 24;
    const step = 22 * f;
    return alongBand(frame, step, (x, y, vertical) =>
      Math.floor((vertical ? y : x) / step) % 2 === 0
        ? `<circle cx="${round(x)}" cy="${round(y)}" r="${round(1.2 * f)}" fill="${palette.accent}"/>`
        : `<path d="${pathOf([[x, y - 5.5 * f], [x + 4 * f, y - 1.5 * f], [x, y + 5.5 * f], [x - 4 * f, y - 1.5 * f]])}" fill="${palette.accent}"/><path d="M${round(x - 4 * f)} ${round(y - 1.5 * f)}L${round(x + 4 * f)} ${round(y - 1.5 * f)}" stroke="${palette.bg}" stroke-width="${round(0.6 * f)}"/>`,
    );
  },

  emblem: ({ cx, cy, r, palette }) => {
    const k = r / 108;
    const ids = idSequence("engagement-");
    const { accent, ink, bg } = palette;
    const box = { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r };
    const stroke = (color: string, width: number) => `stroke="${color}" stroke-width="${round(width * k)}" stroke-linecap="round" stroke-linejoin="round" fill="none"`;
    const u = (x: number, y: number): Point => [cx + x * k, cy + y * k];

    // The band: a ring seen nearly face on, its thickness showing below the opening.
    const [bx, by] = u(0, 20);
    const outer = ellipsePoints(bx, by, 38 * k, 36 * k, 0, 120);
    const inner = ellipsePoints(bx, by - 2.5 * k, 29 * k, 26.5 * k, 0, 120).reverse();
    const band = `${pathOf(outer)}${pathOf(inner)}`;
    const innerEdge = pathOf(ellipsePoints(bx, by + 1 * k, 29.5 * k, 28 * k, 0, 120));
    const shine = `M${round(bx - 33 * k)} ${round(by - 8 * k)}Q${round(bx - 35 * k)} ${round(by + 14 * k)} ${round(bx - 22 * k)} ${round(by + 28 * k)}`;

    // The stone: table, crown, girdle and pavilion, with its facet lines.
    const [table, girdle, top, waist, culet] = [9, 17, -52, -40, -18];
    const stone = pathOf([u(-table, top), u(table, top), u(girdle, waist), u(0, culet), u(-girdle, waist)]);
    const crown = pathOf([u(-table, top), u(table, top), u(girdle, waist), u(-girdle, waist)]);
    const facets = [
      `M${u(-table, top).map(round).join(" ")}L${u(-6, waist).map(round).join(" ")}L${u(0, top).map(round).join(" ")}L${u(6, waist).map(round).join(" ")}L${u(table, top).map(round).join(" ")}`,
      `M${u(-girdle, waist).map(round).join(" ")}L${u(-6, waist).map(round).join(" ")}M${u(girdle, waist).map(round).join(" ")}L${u(6, waist).map(round).join(" ")}`,
      `M${u(-girdle, waist).map(round).join(" ")}L${u(0, culet).map(round).join(" ")}M${u(-6, waist).map(round).join(" ")}L${u(0, culet).map(round).join(" ")}M${u(6, waist).map(round).join(" ")}L${u(0, culet).map(round).join(" ")}`,
    ].join("");
    const pavilionShade = pathOf([u(0, culet), u(6, waist), u(girdle, waist)]);
    const crownShade = pathOf([u(table, top), u(girdle, waist), u(6, waist)]);
    const setting = pathOf([u(-9, -22), u(9, -22), u(6, -14), u(-6, -14)]);
    const claws = `M${u(-7, -21).map(round).join(" ")}L${u(-16, -39).map(round).join(" ")}M${u(7, -21).map(round).join(" ")}L${u(16, -39).map(round).join(" ")}M${u(-3, -21).map(round).join(" ")}L${u(-6, -40).map(round).join(" ")}M${u(3, -21).map(round).join(" ")}L${u(6, -40).map(round).join(" ")}`;

    return [
      medallion(cx, cy, r, accent, palette.faint),
      `<path d="${band}" fill="${bg}" fill-rule="evenodd"/>`,
      hatch(ids, band, { box, color: accent, angle: 70, spacing: 2.2 * k, width: 0.6 * k }),
      `<path d="${shine}" ${stroke(bg, 3)}/>`,
      `<path d="${pathOf(outer)}" ${stroke(ink, 1.5)}/>`,
      `<path d="${pathOf(inner)}" ${stroke(ink, 1.2)}/>`,
      `<path d="${innerEdge}" ${stroke(ink, 0.6)} stroke-dasharray="${round(40 * k)} ${round(200 * k)}" stroke-dashoffset="${round(-60 * k)}"/>`,
      `<path d="${setting}" fill="${bg}"/>`,
      hatch(ids, setting, { box, color: accent, angle: 90, spacing: 1.6 * k, width: 0.6 * k, outline: 1.1 * k }),
      `<path d="${stone}" fill="${bg}"/>`,
      hatch(ids, pavilionShade, { box, color: ink, angle: 30, spacing: 1.6 * k, width: 0.5 * k }),
      hatch(ids, crownShade, { box, color: ink, angle: -30, spacing: 1.8 * k, width: 0.5 * k }),
      `<path d="${facets}" ${stroke(ink, 0.7)}/>`,
      `<path d="${crown}" ${stroke(ink, 0.9)}/>`,
      `<path d="${stone}" ${stroke(ink, 1.4)}/>`,
      `<path d="${claws}" ${stroke(accent, 1.6)}/>`,
      sparkle(cx - 28 * k, cy - 54 * k, 6 * k, ink),
      sparkle(cx + 26 * k, cy - 60 * k, 4.5 * k, accent),
      sparkle(cx + 34 * k, cy - 34 * k, 3.5 * k, ink),
      sparkle(cx - 38 * k, cy - 30 * k, 3 * k, accent),
    ].join("");
  },
};
