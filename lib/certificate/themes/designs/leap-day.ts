import { ellipsePoints, hatch, idSequence, limbPoints as limb, medallion, pathOf, rotate, round, type Point } from "@/lib/certificate/themes/engrave";
import type { ThemeDrawing } from "@/lib/certificate/themes/types";

// Leap Day: a frog at the top of its leap from one lily pad to the next,
// its path a dotted arc, ripples where it will land; a band of small leaping arcs.

/** Toes fanned from `at`, each ending in a round pad: [x, y] offsets of the tips. */
function toes(at: Point, tips: readonly Point[]): { lines: string; pads: Point[] } {
  const lines = tips.map(([tx, ty]) => `M${round(at[0])} ${round(at[1])}L${round(at[0] + tx)} ${round(at[1] + ty)}`).join("");
  return { lines, pads: tips.map(([tx, ty]): Point => [at[0] + tx, at[1] + ty]) };
}

export const leapDay: ThemeDrawing = {
  band: (frame) => {
    const { width, height, inset, band, palette } = frame;
    const f = band / 24;
    const middle = inset + band / 2;
    const step = 26 * f;
    const lift = 7 * f;
    const parts: string[] = [];
    const hop = (x1: number, y1: number, x2: number, y2: number, dx: number, dy: number) =>
      `M${round(x1)} ${round(y1)}Q${round((x1 + x2) / 2 + dx)} ${round((y1 + y2) / 2 + dy)} ${round(x2)} ${round(y2)}`;
    const dot = (x: number, y: number) => `<circle cx="${round(x)}" cy="${round(y)}" r="${round(1.3 * f)}" fill="${palette.accent}"/>`;
    const d: string[] = [];
    for (let x = inset + band; x + step <= width - inset - band; x += step) {
      d.push(hop(x, middle + 3 * f, x + step, middle + 3 * f, 0, -2 * lift), hop(x, height - middle - 3 * f, x + step, height - middle - 3 * f, 0, 2 * lift));
      parts.push(dot(x, middle + 3 * f), dot(x, height - middle - 3 * f));
    }
    for (let y = inset + band; y + step <= height - inset - band; y += step) {
      d.push(hop(middle + 3 * f, y, middle + 3 * f, y + step, -2 * lift, 0), hop(width - middle - 3 * f, y, width - middle - 3 * f, y + step, 2 * lift, 0));
      parts.push(dot(middle + 3 * f, y), dot(width - middle - 3 * f, y));
    }
    return `<path d="${d.join("")}" stroke="${palette.accent}" stroke-width="${round(0.9 * f)}" stroke-dasharray="${round(1.5 * f)} ${round(2 * f)}" fill="none"/>${parts.join("")}`;
  },

  emblem: ({ cx, cy, r, palette }) => {
    const k = r / 108;
    const ids = idSequence("leap-day-");
    const { accent, ink, bg } = palette;
    const box = { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r };
    const stroke = (color: string, width: number) => `stroke="${color}" stroke-width="${round(width * k)}" stroke-linecap="round" stroke-linejoin="round" fill="none"`;
    const clip = ids();

    // The frog, facing right, in its own units about its middle; placed at the top of the arc.
    const origin: Point = [cx + 8 * k, cy - 24 * k];
    const s = 1.32 * k;
    const tilt = -6;
    const at = (x: number, y: number): Point => rotate([origin[0] + x * s, origin[1] + y * s], origin, tilt);
    const p = (x: number, y: number) => at(x, y).map(round).join(" ");
    const shape = (points: readonly Point[]) => pathOf(points.map(([x, y]) => at(x, y)));

    const body = `M${p(21, -3)}C${p(20, -7.5)} ${p(17, -10)} ${p(12, -10.5)}C${p(4, -11)} ${p(-8, -9)} ${p(-15, -3.5)}C${p(-18, -0.5)} ${p(-15, 5)} ${p(-8, 5.5)}C${p(0, 6.5)} ${p(10, 5.5)} ${p(15, 2.5)}C${p(18, 1)} ${p(21, 0)} ${p(21, -3)}Z`;
    const belly = `M${p(-14, 2.5)}C${p(-4, 6.5)} ${p(8, 5.5)} ${p(16, 1.5)}`;
    const farThigh = shape(limb([[-10, -2, 5.5], [-24, -6, 3.6], [-37, -8, 2.4]]));
    const nearThigh = shape(limb([[-9, 1, 7], [-24, 4, 4.6], [-38, 7, 2.8]]));
    const nearArm = shape(limb([[9, 3.5, 3.6], [15, 9, 2.6], [22, 11, 2]]));
    const farArm = shape(limb([[11, 1, 3], [18, 5, 2.2], [25, 6, 1.7]]));
    const feet = [
      toes(at(-37, -8), [[-9 * s, -4 * s], [-10 * s, -1 * s], [-8.5 * s, 2 * s]].map(([x, y]): Point => rotate([x, y], [0, 0], tilt))),
      toes(at(-38, 7), [[-10 * s, 1 * s], [-10.5 * s, 4.5 * s], [-8 * s, 8 * s]].map(([x, y]): Point => rotate([x, y], [0, 0], tilt))),
      toes(at(22, 11), [[4.5 * s, 0], [4 * s, 3 * s], [2 * s, 4.5 * s]].map(([x, y]): Point => rotate([x, y], [0, 0], tilt))),
      toes(at(25, 6), [[4.5 * s, -1 * s], [4.5 * s, 2 * s]].map(([x, y]): Point => rotate([x, y], [0, 0], tilt))),
    ];
    const [eyeX, eyeY] = at(12, -10.5);

    // The pads and the water.
    // A pad is an ellipse with a wedge cut to its middle, `notch` of 72 steps round.
    const pad = (x: number, y: number, rx: number, ry: number, notch: number) => {
      const rim = ellipsePoints(cx + x * k, cy + y * k, rx * k, ry * k, 0, 72);
      const outline = pathOf([[cx + x * k, cy + y * k], ...Array.from({ length: 65 }, (_, i) => rim[(notch + 4 + i) % 72])]);
      const veins = [20, 60, 100, 140, 200, 240, 300, 340]
        .map((degrees) => {
          const t = (degrees * Math.PI) / 180;
          return `M${round(cx + x * k)} ${round(cy + y * k)}L${round(cx + (x + rx * 0.9 * Math.cos(t)) * k)} ${round(cy + (y + ry * 0.9 * Math.sin(t)) * k)}`;
        })
        .join("");
      return [
        `<path d="${outline}" fill="${bg}"/>`,
        hatch(ids, outline, { box, color: accent, angle: 0, spacing: 1.8 * k, width: 0.6 * k }),
        `<path d="${veins}" ${stroke(bg, 0.9)}/>`,
        `<path d="${outline}" ${stroke(ink, 1.2)}/>`,
      ].join("");
    };
    const ripples = [[24, 8], [32, 10.5], [41, 13.5]]
      .map(([rx, ry], i) => `<path d="${pathOf(ellipsePoints(cx + 50 * k, cy + 50 * k, rx * k, ry * k, 0, 72))}" ${stroke(accent, 0.8 - i * 0.15)} stroke-dasharray="${round((6 - i) * k)} ${round((3 + i * 2) * k)}"/>`)
      .join("");
    const water = [58, 64, 70]
      .map((dy, i) => `M${round(cx - (76 - i * 8) * k)} ${round(cy + dy * k)}L${round(cx - (30 + i * 6) * k)} ${round(cy + dy * k)}`)
      .join("");

    return [
      medallion(cx, cy, r, accent, palette.faint),
      `<clipPath id="${clip}"><circle cx="${round(cx)}" cy="${round(cy)}" r="${round(r - 25 * k)}"/></clipPath>`,
      `<g clip-path="url(#${clip})">`,
      ripples,
      `<path d="${water}" ${stroke(accent, 0.7)} stroke-dasharray="${round(7 * k)} ${round(4 * k)}"/>`,
      pad(-52, 44, 21, 6.5, 12),
      pad(50, 50, 18, 5.8, 60),
      `<path d="M${round(cx - 46 * k)} ${round(cy + 40 * k)}Q${round(cx + 2 * k)} ${round(cy - 92 * k)} ${round(cx + 48 * k)} ${round(cy + 44 * k)}" ${stroke(ink, 1)} stroke-dasharray="${round(1 * k)} ${round(3.4 * k)}"/>`,
      `</g>`,

      `<path d="${farThigh}" fill="${bg}"/>`,
      hatch(ids, farThigh, { box, color: accent, angle: 30, spacing: 1.5 * k, width: 0.6 * k, outline: 1 * k }),
      `<path d="${farArm}" fill="${bg}"/>`,
      hatch(ids, farArm, { box, color: accent, angle: 30, spacing: 1.5 * k, width: 0.6 * k, outline: 1 * k }),
      `<path d="${body}" fill="${bg}"/>`,
      hatch(ids, body, { box, color: accent, angle: 30, spacing: 2.2 * k, width: 0.7 * k }),
      `<path d="${belly}" ${stroke(ink, 0.7)}/>`,
      `<path d="${body}" ${stroke(ink, 1.4)}/>`,
      `<path d="${nearThigh}" fill="${bg}"/>`,
      hatch(ids, nearThigh, { box, color: accent, angle: -30, spacing: 2 * k, width: 0.6 * k, outline: 1.2 * k }),
      `<path d="${nearArm}" fill="${bg}"/>`,
      hatch(ids, nearArm, { box, color: accent, angle: -30, spacing: 2 * k, width: 0.6 * k, outline: 1.1 * k }),
      feet.map(({ lines }) => `<path d="${lines}" ${stroke(ink, 1)}/>`).join(""),
      feet.flatMap(({ pads }) => pads).map(([x, y]) => `<circle cx="${round(x)}" cy="${round(y)}" r="${round(1.2 * k)}" fill="${ink}"/>`).join(""),
      `<circle cx="${round(eyeX)}" cy="${round(eyeY)}" r="${round(3.6 * k)}" fill="${bg}" stroke="${ink}" stroke-width="${round(1.2 * k)}"/>`,
      `<circle cx="${round(eyeX + 0.6 * k)}" cy="${round(eyeY)}" r="${round(1.8 * k)}" fill="${ink}"/>`,
      `<path d="M${p(21, -1.8)}Q${p(17, -0.5)} ${p(13, -2.2)}" ${stroke(ink, 0.8)}/>`,
    ].join("");
  },
};
