import { alongBand, hatch, idSequence, limbPoints, medallion, pathOf, rotate, round, type Point } from "@/lib/certificate/themes/engrave";
import type { ThemeDrawing } from "@/lib/certificate/themes/types";

// A new home: a house with a tiled roof, a smoking chimney, lit windows
// and a front door, and its key lying before it; a band of small houses.

export const newHome: ThemeDrawing = {
  band: (frame) => {
    const { band, palette } = frame;
    const f = band / 24;
    const step = 22 * f;
    return alongBand(frame, step, (x, y, vertical) => {
      if (Math.floor((vertical ? y : x) / step) % 2 === 0) return `<circle cx="${round(x)}" cy="${round(y)}" r="${round(1.2 * f)}" fill="${palette.accent}"/>`;
      const house = pathOf([[x, y - 6 * f], [x + 6 * f, y - 1 * f], [x + 4.4 * f, y - 1 * f], [x + 4.4 * f, y + 5 * f], [x - 4.4 * f, y + 5 * f], [x - 4.4 * f, y - 1 * f], [x - 6 * f, y - 1 * f]]);
      return `<path d="${house}" fill="${palette.accent}"/><rect x="${round(x - 1.2 * f)}" y="${round(y + 1.4 * f)}" width="${round(2.4 * f)}" height="${round(3.6 * f)}" fill="${palette.bg}"/>`;
    });
  },

  emblem: ({ cx, cy, r, palette }) => {
    const k = r / 108;
    const ids = idSequence("new-home-");
    const { accent, ink, bg } = palette;
    const box = { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r };
    const u = (x: number, y: number): Point => [cx + x * k, cy + y * k];
    const xy = (x: number, y: number) => u(x, y).map(round).join(" ");
    const rect = (x1: number, y1: number, x2: number, y2: number) => pathOf([u(x1, y1), u(x2, y1), u(x2, y2), u(x1, y2)]);
    const stroke = (color: string, width: number) => `stroke="${color}" stroke-width="${round(width * k)}" stroke-linecap="round" stroke-linejoin="round" fill="none"`;

    // The house.
    const walls = rect(-36, -16, 30, 30);
    const roof = pathOf([u(-3, -56), u(40, -14), u(-46, -14)]);
    const chimney = rect(14, -46, 23, -30);
    const smoke = `M${xy(18.5, -48)}c${round(-5 * k)} ${round(-4 * k)} ${round(4 * k)} ${round(-7 * k)} ${round(-1 * k)} ${round(-11 * k)}s${round(3 * k)} ${round(-7 * k)} ${round(-1 * k)} ${round(-10 * k)}`;
    // Courses of tiles: rules across the roof, each as wide as the roof at its height.
    const tiles = [-46, -39, -32, -25, -18].map((y) => {
      const t = (y + 56) / 42;
      return `M${xy(-3 - 43 * t, y)}L${xy(-3 + 43 * t, y)}`;
    }).join("");
    const door = `M${xy(-14, 30)}L${xy(-14, 8)}Q${xy(-6, 0)} ${xy(2, 8)}L${xy(2, 30)}Z`;
    const windows = [rect(-30, -6, -20, 6), rect(12, -6, 24, 6)];
    const mullions = `M${xy(-25, -6)}L${xy(-25, 6)}M${xy(-30, 0)}L${xy(-20, 0)}M${xy(18, -6)}L${xy(18, 6)}M${xy(12, 0)}L${xy(24, 0)}`;

    // The key, lying aslant before the house: a ring bow, a shaft, and a toothed bit.
    const pivot = u(-2, 50);
    const keyAt = (x: number, y: number): Point => rotate(u(x, y), pivot, -8);
    const keyPath = (points: readonly Point[]) => pathOf(points.map(([x, y]) => keyAt(x, y)));
    const bowCentre = keyAt(-40, 50);
    const bowOuter = Array.from({ length: 60 }, (_, i): Point => {
      const t = (2 * Math.PI * i) / 60;
      const wave = 1 + 0.08 * Math.cos(4 * t);
      return [-40 + 10.5 * wave * Math.cos(t), 50 + 10.5 * wave * Math.sin(t)];
    });
    const bow = `${keyPath(bowOuter)}${pathOf(Array.from({ length: 40 }, (_, i): Point => [bowCentre[0] + 4.6 * k * Math.cos((-2 * Math.PI * i) / 40), bowCentre[1] + 4.6 * k * Math.sin((-2 * Math.PI * i) / 40)]))}`;
    const shaft = keyPath([[-30, 47.6], [38, 47.6], [38, 52.4], [-30, 52.4]]);
    const bit = keyPath([[22, 52], [36, 52], [36, 63], [32, 63], [32, 58], [28, 58], [28, 61], [22, 61]]);
    const collar = pathOf(limbPoints([keyAt(-28, 45), keyAt(-28, 55)].map(([x, y]) => [x, y, 3 * k] as const)));

    return [
      medallion(cx, cy, r, accent, palette.faint),
      `<path d="${smoke}" ${stroke(ink, 0.9)}/>`,
      `<path d="${chimney}" fill="${bg}"/>`,
      hatch(ids, chimney, { box, color: accent, angle: 0, spacing: 2.2 * k, width: 0.6 * k, outline: 1.1 * k }),
      `<path d="${walls}" fill="${bg}"/>`,
      hatch(ids, walls, { box, color: accent, angle: 0, spacing: 3.2 * k, width: 0.45 * k }),
      `<path d="${walls}" ${stroke(ink, 1.3)}/>`,
      `<path d="${roof}" fill="${bg}"/>`,
      hatch(ids, roof, { box, color: ink, angle: 45, spacing: 2.4 * k, width: 0.55 * k }),
      `<path d="${tiles}" ${stroke(bg, 1.4)}/>`,
      `<path d="${roof}" ${stroke(ink, 1.4)}/>`,
      ...windows.map((w) => `<path d="${w}" fill="${accent}" fill-opacity="0.75" stroke="${ink}" stroke-width="${round(1.1 * k)}"/>`),
      `<path d="${mullions}" ${stroke(ink, 0.9)}/>`,
      `<path d="${door}" fill="${bg}"/>`,
      hatch(ids, door, { box, color: ink, angle: 90, spacing: 2 * k, width: 0.6 * k, outline: 1.2 * k }),
      `<circle cx="${round(cx - 1 * k)}" cy="${round(cy + 20 * k)}" r="${round(1.2 * k)}" fill="${accent}"/>`,
      `<path d="M${xy(-58, 30)}L${xy(58, 30)}" ${stroke(ink, 1.2)}/>`,
      `<path d="${bow}" fill="${bg}" fill-rule="evenodd"/>`,
      hatch(ids, bow, { box, color: accent, angle: 30, spacing: 1.6 * k, width: 0.6 * k }),
      `<path d="${bow}" ${stroke(ink, 1.2)}/>`,
      `<path d="${shaft}${bit}" fill="${bg}"/>`,
      hatch(ids, `${shaft}${bit}`, { box, color: accent, angle: -8, spacing: 1.6 * k, width: 0.6 * k }),
      `<path d="${shaft}" ${stroke(ink, 1.1)}/>`,
      `<path d="${bit}" ${stroke(ink, 1.1)}/>`,
      `<path d="${collar}" fill="${ink}"/>`,
    ].join("");
  },
};
