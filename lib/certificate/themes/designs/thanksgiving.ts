import { alongBand, ellipsePoints, medallion, pathOf, round, rotate, type Point } from "@/lib/certificate/themes/engrave";
import { penFor, type Pen } from "@/lib/certificate/themes/designs/national/kit";
import type { Palette, ThemeDrawing } from "@/lib/certificate/themes/types";

// Thanksgiving, each in its own country.
// The United States: a turkey, its tail fanned, every feather banded at the
// tip; a band of acorns. Canada: a sheaf of wheat bound at the waist, maple leaves fallen at
// its foot, since Thanksgiving there is a harvest feast and Canada Day already has the leaf
// alone; a band of ears of wheat and maple leaves. Drawn in the emblem's units with the
// national designs' pen: 108 to the rim, the drawing within about 72 of the centre.

/** A tail feather fanned from `pivot`, leaning `angle` degrees from upright, banded at its tip. */
function feather(pen: Pen, [px, py]: Point, angle: number, length: number): string {
  const a = (angle * Math.PI) / 180;
  const along = (t: number): Point => [px + Math.sin(a) * length * t, py - Math.cos(a) * length * t];
  const shape = (centre: Point, rx: number, ry: number) => {
    const [cx, cy] = pen.u(centre[0], centre[1]);
    return pathOf(ellipsePoints(cx, cy, rx * pen.k, ry * pen.k, angle));
  };
  const [tipX, tipY] = along(0.86);
  const [endX, endY] = along(0.99);
  return [
    pen.engrave(shape(along(0.55), 9.5, length * 0.46), { angle: angle, spacing: 2.4, width: 0.45, outline: 1.2 }),
    pen.solid(shape([tipX, tipY], 7, 6.5)),
    pen.solid(shape([tipX, tipY], 4.2, 3.6), pen.palette.accent),
    pen.line(`M${pen.xy(px, py)}L${pen.xy(endX, endY)}`, { width: 0.8 }),
  ].join("");
}

function turkey(pen: Pen): string {
  const { accent, ink } = pen.palette;
  const pivot: Point = [6, 18];
  const tail = [-76, -57, -38, -19, 0, 19, 38, 57, 76].map((angle) => feather(pen, pivot, angle, 66)).join("");

  const body = pen.poly(ellipsePoints(8, 33, 30, 24));
  const neck = pen.smooth([[-10, 28], [-19, 14], [-21, 0], [-18, -9]], false);
  const head = pen.circle(-18, -13, 7.5);
  const beak = pen.poly([[-25, -15], [-33, -12], [-25, -10]]);
  const wattle = pen.smooth([[-25, -9], [-29, -2], [-26, 5], [-22, 3]], false);
  const legs = [
    [2, 55, -1, 67],
    [16, 55, 17, 67],
  ]
    .map(([x1, y1, x2, y2]) => `M${pen.xy(x1, y1)}L${pen.xy(x2, y2)}M${pen.xy(x2, y2)}l${round(-6 * pen.k)} ${round(3 * pen.k)}M${pen.xy(x2, y2)}l${round(pen.k)} ${round(5 * pen.k)}M${pen.xy(x2, y2)}l${round(6 * pen.k)} ${round(3 * pen.k)}`)
    .join("");

  return [
    tail,
    pen.line(legs, { width: 1.4 }),
    pen.engrave(body, { angle: 0, spacing: 2.2, width: 0.5, outline: 1.4 }),
    // The neck, outlined: a broad stroke in ink with the ground laid along its middle.
    pen.line(neck, { width: 7 }),
    pen.line(neck, { color: pen.palette.bg, width: 4.4 }),
    pen.engrave(head, { angle: 45, spacing: 1.6, width: 0.4, outline: 1.3 }),
    pen.solid(pen.circle(-20, -15, 1.4), ink),
    pen.solid(beak, accent),
    pen.line(wattle, { color: accent, width: 2.6 }),
  ].join("");
}

/** A maple leaf on a box of `size`, its stem down, turned by `angle` degrees about (x, y). */
function mapleLeaf(x: number, y: number, size: number, angle: number): Point[] {
  const outline: readonly Point[] = [
    [50, 3], [57, 17], [64, 13], [62, 34], [75, 21], [78, 30], [91, 27], [87, 42], [95, 46], [74, 62], [77, 71],
    [56, 67], [53, 84], [47, 84], [44, 67], [23, 71], [26, 62], [5, 46], [13, 42], [9, 27], [22, 30], [25, 21],
    [38, 34], [36, 13], [43, 17],
  ];
  const s = size / 100;
  return outline.map(([px, py]) => rotate([x + (px - 50) * s, y + (py - 50) * s], [x, y], angle));
}

/** An ear of wheat in the emblem's units, its base at (x, y), leaning `angle` degrees. */
function ear(pen: Pen, x: number, y: number, angle: number, length: number): string {
  const a = (angle * Math.PI) / 180;
  const [ux, uy] = [Math.sin(a), -Math.cos(a)];
  const grains: string[] = [];
  const awns: string[] = [];
  for (let i = 0; i < 7; i += 1) {
    const t = length * (0.18 + i * 0.12);
    const [gx, gy] = [x + ux * t, y + uy * t];
    for (const side of [-1, 1]) {
      const [ox, oy] = [-uy * side * 3.4, ux * side * 3.4];
      const [cx, cy] = pen.u(gx + ox, gy + oy);
      grains.push(pathOf(ellipsePoints(cx, cy, 2.7 * pen.k, 5.2 * pen.k, angle + side * 24, 24)));
      const [ax, ay] = [gx + ox + ux * 4, gy + oy + uy * 4];
      awns.push(`M${pen.xy(ax, ay)}L${pen.xy(ax + (ux - side * uy * 0.35) * 13, ay + (uy + side * ux * 0.35) * 13)}`);
    }
  }
  // Solid grains, outlined: an engraved fill on each of them would put a clip path on every
  // grain, over a hundred in one sheaf, for ruling too fine to see.
  const kernels = grains.join("");
  return [pen.line(awns.join(""), { color: pen.palette.accent, width: 0.5 }), pen.solid(kernels, pen.palette.accent), pen.line(kernels, { width: 0.5 })].join("");
}

function sheaf(pen: Pen): string {
  const { accent } = pen.palette;
  const tie: Point = [0, 18];
  const leans = [-36, -27, -18, -9, 0, 9, 18, 27, 36];
  const stalks = leans
    .map((lean, i) => {
      const a = (lean * Math.PI) / 180;
      const top: Point = [tie[0] + Math.sin(a) * 40, tie[1] - Math.cos(a) * 40];
      return `M${pen.xy((i - 4) * 3.4, 62)}L${pen.xy(tie[0] + (i - 4) * 0.9, tie[1])}L${pen.xy(top[0], top[1])}`;
    })
    .join("");
  const ears = leans
    .map((lean) => {
      const a = (lean * Math.PI) / 180;
      return ear(pen, tie[0] + Math.sin(a) * 40, tie[1] - Math.cos(a) * 40, lean, 30);
    })
    .join("");
  const band = pen.smooth([[-15, 14], [0, 21], [15, 14]], false) + pen.smooth([[-15, 21], [0, 28], [15, 21]], false);
  const leaf = (x: number, y: number, size: number, angle: number) => pen.poly(mapleLeaf(x, y, size, angle));

  return [
    pen.line(stalks, { width: 1.1 }),
    ears,
    pen.line(band, { color: accent, width: 3 }),
    // Fallen leaves, solid: ruled, a leaf this small reads as noise.
    pen.solid(leaf(-44, 58, 26, -28), accent),
    pen.solid(leaf(40, 60, 21, 34), accent, 0.7),
    pen.solid(leaf(56, 44, 14, 70), accent),
  ].join("");
}

/** An emblem drawn with the pen, inside the occasions' medallion. */
function emblemWith(draw: (pen: Pen) => string, prefix: string): ThemeDrawing["emblem"] {
  return ({ cx, cy, r, palette }) => [medallion(cx, cy, r, palette.accent, palette.faint), draw(penFor({ cx, cy, r, palette }, prefix))].join("");
}

/** An acorn upright at (x, y), `f` the band's unit. */
function acorn(x: number, y: number, f: number, palette: Palette): string {
  const cap = `M${round(x - 4.6 * f)} ${round(y - 1 * f)}Q${round(x)} ${round(y - 6 * f)} ${round(x + 4.6 * f)} ${round(y - 1 * f)}Z`;
  return [
    `<path d="${cap}" fill="${palette.accent}"/>`,
    `<ellipse cx="${round(x)}" cy="${round(y + 3 * f)}" rx="${round(3.4 * f)}" ry="${round(4.4 * f)}" fill="none" stroke="${palette.accent}" stroke-width="${round(1.1 * f)}"/>`,
    `<path d="M${round(x)} ${round(y - 5 * f)}l${round(1.4 * f)} ${round(-2.6 * f)}" stroke="${palette.accent}" stroke-width="${round(1.1 * f)}" stroke-linecap="round"/>`,
  ].join("");
}

/** A small ear of wheat upright at (x, y): three pairs of grains on a stalk. */
function bandEar(x: number, y: number, f: number, palette: Palette): string {
  const grains = [0, 1, 2]
    .flatMap((i) =>
      [-1, 1].map((side) => {
        const gx = x + side * 1.8 * f;
        const gy = y + (1.5 - i * 3.6) * f;
        return pathOf(ellipsePoints(gx, gy, 1.4 * f, 2.8 * f, side * 24, 16));
      }),
    )
    .join("");
  return [
    `<path d="M${round(x)} ${round(y - 7 * f)}L${round(x)} ${round(y + 7 * f)}" stroke="${palette.accent}" stroke-width="${round(0.8 * f)}"/>`,
    `<path d="${grains}" fill="${palette.accent}"/>`,
  ].join("");
}

export const thanksgivingUs: ThemeDrawing = {
  band: (frame) => {
    const f = frame.band / 24;
    const step = 26 * f;
    return alongBand(frame, step, (x, y, vertical) =>
      Math.floor((vertical ? y : x) / step) % 2 === 0
        ? `<circle cx="${round(x)}" cy="${round(y)}" r="${round(1.3 * f)}" fill="${frame.palette.accent}"/>`
        : acorn(x, y, f, frame.palette),
    );
  },
  emblem: emblemWith(turkey, "thanksgiving-us-"),
};

export const thanksgivingCanada: ThemeDrawing = {
  band: (frame) => {
    const f = frame.band / 24;
    const step = 26 * f;
    return alongBand(frame, step, (x, y, vertical) => {
      const n = Math.floor((vertical ? y : x) / step);
      if (n % 2 === 0) return `<circle cx="${round(x)}" cy="${round(y)}" r="${round(1.3 * f)}" fill="${frame.palette.accent}"/>`;
      return n % 4 === 1
        ? bandEar(x, y, f, frame.palette)
        : `<path d="${pathOf(mapleLeaf(x, y, 15 * f, 0))}" fill="${frame.palette.accent}"/>`;
    });
  },
  emblem: emblemWith(sheaf, "thanksgiving-canada-"),
};
