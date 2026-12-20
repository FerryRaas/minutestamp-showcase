import { ground, type NationalSymbol, type Pen } from "@/lib/certificate/themes/designs/national/kit";
import { limbPoints, round } from "@/lib/certificate/themes/engrave";

// The rest of Europe.
// Andorra, Monaco, San Marino and the Holy See keep the template's star:
// San Marino's three towers are its arms and its flag, the Holy See's every symbol is a
// religious one, and neither Andorra nor Monaco has one known abroad that suits a
// certificate. Armenia's Ararat and Slovenia's Triglav were set aside as their arms.

type Pt = readonly [number, number];

const limb = (pen: Pen, points: (readonly [number, number, number])[]) => pen.poly(limbPoints(points).map(([x, y]) => [x, y]));

function blade(pen: Pen, base: Pt, tip: Pt, width: number, point = 0.5): string {
  const [dx, dy] = [tip[0] - base[0], tip[1] - base[1]];
  const length = Math.hypot(dx, dy) || 1;
  const [nx, ny] = [-dy / length, dx / length];
  const mid: Pt = [base[0] + dx * point, base[1] + dy * point];
  return pen.smooth([base, [mid[0] + (nx * width) / 2, mid[1] + (ny * width) / 2], tip, [mid[0] - (nx * width) / 2, mid[1] - (ny * width) / 2]]);
}

const waves = (pen: Pen, ys: readonly number[]) =>
  pen.line(ys.map((y) => pen.smooth(Array.from({ length: 10 }, (_, j): [number, number] => [-62 + j * 13.8, y + (j % 2 === 0 ? 0 : 2.2)]), false)).join(""), { color: pen.palette.accent, width: 1 });

type Roof = "cone" | "crenel" | "dome" | "spire" | "flat";

/** A tower from `bottom` up to `top`, `width` across, with its roof and a slit or two. */
function tower(pen: Pen, x: number, width: number, bottom: number, top: number, roof: Roof, round_ = false): string {
  const half = width / 2;
  const body = pen.poly([[x - half, bottom], [x + half, bottom], [x + half, top], [x - half, top]]);
  const parts = [pen.engrave(body, { angle: round_ ? 90 : 0, spacing: round_ ? 1.8 : 2.4, width: 0.45, outline: 1.1 })];
  if (roof === "cone") parts.push(pen.engrave(pen.poly([[x - half - 2, top], [x + half + 2, top], [x, top - width * 1.1]]), { angle: 60, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1 }));
  if (roof === "spire") parts.push(pen.engrave(pen.poly([[x - half - 1, top], [x + half + 1, top], [x, top - width * 1.9]]), { angle: 60, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1 }));
  if (roof === "dome") parts.push(pen.engrave(pen.smooth([[x - half, top], [x - half * 0.8, top - half * 0.9], [x, top - half * 1.4], [x + half * 0.8, top - half * 0.9], [x + half, top]]), { angle: 0, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1 }));
  if (roof === "crenel") {
    const count = Math.max(2, Math.floor(width / 5));
    const step = width / count;
    const merlons = Array.from({ length: count }, (_, i) => {
      const left = x - half + i * step + step * 0.15;
      return pen.poly([[left, top], [left + step * 0.6, top], [left + step * 0.6, top - 4], [left, top - 4]]);
    }).join("");
    parts.push(pen.engrave(merlons, { angle: 0, spacing: 1.2, width: 0.4, outline: 0.8 }));
  }
  const slits = [0.35, 0.65].filter((f) => (bottom - top) * f > 8).map((f) => pen.poly([[x - 1, top + (bottom - top) * f], [x + 1, top + (bottom - top) * f], [x + 1, top + (bottom - top) * f + 5], [x - 1, top + (bottom - top) * f + 5]])).join("");
  if (slits) parts.push(pen.solid(slits));
  return parts.join("");
}

/** A curtain wall between two points on its base, `height` high, crenellated. */
function wall(pen: Pen, x1: number, x2: number, bottom: number, height: number): string {
  const body = pen.poly([[x1, bottom], [x2, bottom], [x2, bottom - height], [x1, bottom - height]]);
  const merlons = Array.from({ length: Math.floor((x2 - x1) / 6) }, (_, i) => pen.poly([[x1 + i * 6 + 1, bottom - height], [x1 + i * 6 + 4.4, bottom - height], [x1 + i * 6 + 4.4, bottom - height - 3.6], [x1 + i * 6 + 1, bottom - height - 3.6]])).join("");
  return [pen.engrave(body, { angle: 0, spacing: 2.2, width: 0.45, outline: 1.1 }), merlons ? pen.engrave(merlons, { angle: 0, spacing: 1.2, width: 0.4, outline: 0.8 }) : ""].join("");
}

/** A stone arch from `x1` to `x2` whose opening springs at `spring` and rises to `crown`. */
function archOpening(pen: Pen, x1: number, x2: number, bottom: number, spring: number): string {
  const r = (x2 - x1) / 2;
  return `M${pen.xy(x1, bottom)}L${pen.xy(x1, spring)}A${round(r * pen.k)} ${round(r * pen.k)} 0 0 1 ${pen.xy(x2, spring)}L${pen.xy(x2, bottom)}Z`;
}

/** Albania: the houses of Berat, windows stacked up the hillside. */
const albania: NationalSymbol = (pen) => {
  const rows = [[44, 12, -56], [30, 11, -48], [16, 10, -40], [2, 9, -30], [-12, 8, -20]] as const;
  const houses: string[] = [];
  const windows: string[] = [];
  rows.forEach(([bottom, height, start], row) => {
    for (let x = start + (row % 2) * 4; x < -start - 8; x += 15) {
      houses.push(pen.poly([[x, bottom], [x + 14, bottom], [x + 14, bottom - height], [x, bottom - height]]));
      windows.push(pen.poly([[x + 2, bottom - height + 3], [x + 5, bottom - height + 3], [x + 5, bottom - height + 7], [x + 2, bottom - height + 7]]));
      windows.push(pen.poly([[x + 8, bottom - height + 3], [x + 11, bottom - height + 3], [x + 11, bottom - height + 7], [x + 8, bottom - height + 7]]));
      houses.push(pen.poly([[x - 1, bottom - height], [x + 15, bottom - height], [x + 14, bottom - height - 2.6], [x, bottom - height - 2.6]]));
    }
  });
  const hill = pen.smooth([[-64, 50], [-50, 20], [-30, -4], [-8, -22], [10, -28], [30, -18], [50, 6], [64, 30], [64, 56], [-64, 56]]);
  return [
    pen.engrave(hill, { angle: 30, spacing: 2.8, width: 0.4, outline: 1 }),
    pen.engrave(houses.join(""), { angle: 90, spacing: 5, width: 0.3, outline: 0.9 }),
    pen.solid(windows.join("")),
    waves(pen, [54, 59]),
  ].join("");
};

/** Armenia: the pomegranate, split to its seeds. */
const armenia: NationalSymbol = (pen) => {
  const fruit = pen.smooth([[-2, -28], [-24, -22], [-36, -2], [-34, 22], [-18, 40], [4, 44], [24, 36], [36, 16], [34, -8], [20, -24]]);
  const crown = pen.poly([[-8, -26], [-10, -38], [-5, -32], [-2, -42], [2, -32], [7, -40], [8, -26]]);
  const split = pen.smooth([[6, -6], [18, -12], [30, -4], [30, 12], [20, 22], [8, 16]]);
  const seeds = Array.from({ length: 12 }, (_, i) => pen.circle(12 + (i % 4) * 4.6, -4 + Math.floor(i / 4) * 7 + (i % 2) * 1.6, 2)).join("");
  const leaf = blade(pen, [-4, -30], [-30, -52], 12) + blade(pen, [0, -30], [22, -56], 11);
  return [
    pen.engrave(leaf, { angle: 50, spacing: 1.8, width: 0.45, outline: 1 }),
    pen.engrave(fruit, { angle: 60, spacing: 2, width: 0.45, outline: 1.3 }),
    pen.engrave(crown, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.4, outline: 1 }),
    pen.solid(split, pen.palette.bg),
    pen.line(split, { width: 1.1 }),
    pen.engrave(seeds, { angle: -45, spacing: 1, color: pen.palette.ink, width: 0.4, outline: 0.8 }),
  ].join("");
};

/** Azerbaijan: the buta, the flame-shaped motif of its carpets. */
const azerbaijan: NationalSymbol = (pen) => {
  const buta = pen.smooth([[18, -56], [8, -44], [-8, -32], [-26, -12], [-34, 12], [-26, 38], [-2, 50], [22, 42], [34, 20], [30, -4], [22, -24], [22, -44]]);
  const inner = pen.smooth([[16, -40], [4, -26], [-12, -10], [-20, 12], [-12, 32], [4, 38], [20, 28], [22, 8], [16, -12], [16, -30]]);
  const core = pen.smooth([[6, -8], [-4, 6], [-6, 20], [4, 26], [12, 16], [10, 2]]);
  const dots = Array.from({ length: 14 }, (_, i) => {
    const t = (i / 14) * Math.PI * 2;
    return pen.circle(1 + 30 * Math.cos(t) * 0.9, 8 + 36 * Math.sin(t) * 0.95, 1.4);
  }).join("");
  return [
    pen.engrave(buta, { angle: 45, spacing: 2.2, width: 0.45, outline: 1.3 }),
    pen.engrave(inner, { angle: -45, spacing: 1.6, color: pen.palette.ink, width: 0.45, outline: 1.1 }),
    pen.engrave(core, { angle: 0, spacing: 1.2, width: 0.45, outline: 1 }),
    pen.solid(dots, pen.palette.accent),
  ].join("");
};

/** Belarus: Mir Castle, its towers crowned in the manner of its builders. */
const belarus: NationalSymbol = (pen) => [
  wall(pen, -44, 44, 50, 30),
  tower(pen, -44, 16, 50, -26, "cone"),
  tower(pen, 44, 16, 50, -20, "cone"),
  tower(pen, -12, 14, 50, -36, "spire"),
  tower(pen, 16, 12, 50, -10, "dome"),
  pen.solid(archOpening(pen, -5, 5, 50, 38), pen.palette.bg),
  pen.line(archOpening(pen, -5, 5, 50, 38), { width: 1 }),
  ground(pen, -62, 62, 52),
].join("");

/** Bosnia and Herzegovina: the Old Bridge at Mostar, one arch over the river. */
const bosnia: NationalSymbol = (pen) => {
  const bridge = `M${pen.xy(-50, 10)}L${pen.xy(50, 10)}L${pen.xy(50, 44)}L${pen.xy(38, 44)}Q${pen.xy(0, -24)} ${pen.xy(-38, 44)}L${pen.xy(-50, 44)}Z`;
  const deck = `M${pen.xy(-50, 10)}Q${pen.xy(0, -6)} ${pen.xy(50, 10)}`;
  const banks = pen.smooth([[-66, 58], [-60, 30], [-50, 10], [-44, 58]]) + pen.smooth([[66, 58], [60, 30], [50, 10], [44, 58]]);
  return [
    waves(pen, [48, 54, 60]),
    pen.engrave(banks, { angle: 30, spacing: 2, color: pen.palette.ink, width: 0.45, outline: 1.1 }),
    tower(pen, -52, 14, 44, -10, "flat"),
    tower(pen, 52, 14, 44, -4, "flat"),
    pen.engrave(pen.poly([[-60, -10], [-44, -10], [-52, -22]]) + pen.poly([[44, -4], [60, -4], [52, -16]]), { angle: 60, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.engrave(bridge, { angle: 0, spacing: 2.4, width: 0.45, outline: 1.2 }),
    pen.line(deck, { width: 1.4 }),
  ].join("");
};

/** Bulgaria: a martenitsa, the pair in white and red yarn. */
const bulgaria: NationalSymbol = (pen) => {
  const figure = (x: number, skirt: boolean) => {
    const head = pen.circle(x, -26, 9);
    const body = skirt
      ? pen.poly([[x - 6, -16], [x + 6, -16], [x + 16, 30], [x - 16, 30]])
      : pen.poly([[x - 8, -16], [x + 8, -16], [x + 8, 6], [x + 9, 30], [x + 2, 30], [x, 8], [x - 2, 30], [x - 9, 30], [x - 8, 6]]);
    const arms = `M${pen.xy(x - 7, -12)}L${pen.xy(x - 18, 6)}M${pen.xy(x + 7, -12)}L${pen.xy(x + 18, 6)}`;
    const tassel = Array.from({ length: 7 }, (_, i) => `M${pen.xy(x - 12 + i * 4, 30)}L${pen.xy(x - 13 + i * 4.3, 40)}`).join("");
    return [
      pen.line(arms, { width: 2.4 }),
      pen.engrave(body, { angle: 90, spacing: 1.6, color: skirt ? pen.palette.accent : pen.palette.ink, width: 0.5, outline: 1.1 }),
      pen.line(tassel, { width: 0.9 }),
      pen.engrave(head, { angle: 0, spacing: 4, width: 0.3, outline: 1.1 }),
    ].join("");
  };
  const cord = pen.smooth([[-24, -36], [-14, -50], [0, -54], [14, -50], [24, -36]], false);
  return [pen.line(cord, { color: pen.palette.accent, width: 2 }), pen.line(cord, { width: 0.8 }), figure(-24, false), figure(24, true)].join("");
};

/** Croatia: the walls of Dubrovnik and the Minčeta tower over the sea. */
const croatia: NationalSymbol = (pen) => {
  const roofs = Array.from({ length: 6 }, (_, i) => pen.poly([[-40 + i * 13, 12], [-28 + i * 13, 12], [-34 + i * 13, 2]])).join("");
  return [
    waves(pen, [50, 56]),
    pen.engrave(roofs, { angle: 60, spacing: 1.4, color: pen.palette.accent, width: 0.5, outline: 1 }),
    wall(pen, -58, 58, 46, 32),
    tower(pen, -34, 26, 46, -26, "crenel", true),
    tower(pen, 44, 14, 46, 2, "crenel"),
  ].join("");
};

/** Cyprus: the mouflon, its horns curled. */
const cyprus: NationalSymbol = (pen) => {
  const body = pen.smooth([[-30, -8], [-26, 10], [-20, 20], [0, 22], [20, 20], [32, 12], [36, 0], [30, -10], [10, -12], [-10, -12], [-22, -18]]);
  const head = pen.smooth([[-22, -20], [-30, -24], [-40, -20], [-48, -12], [-46, -6], [-36, -6], [-28, -10]]);
  const horn = pen.smooth([[-26, -24], [-20, -34], [-8, -36], [-2, -26], [-8, -16], [-16, -18], [-12, -24], [-14, -28], [-20, -26]]);
  const leg = (x: number) => limb(pen, [[x, 16, 5], [x, 34, 3], [x, 54, 2.8]]);
  return [
    ground(pen, -58, 56, 56),
    pen.engrave(leg(-14) + leg(22), { angle: 90, spacing: 1.2, color: pen.palette.ink, width: 0.5, outline: 0.9 }),
    pen.engrave(body, { angle: 20, spacing: 2.4, width: 0.45, outline: 1.3 }),
    pen.engrave(leg(-22) + leg(14), { angle: 90, spacing: 1.2, color: pen.palette.ink, width: 0.5, outline: 0.9 }),
    pen.engrave(head, { angle: 20, spacing: 2.4, width: 0.45, outline: 1.3 }),
    pen.engrave(horn, { angle: 60, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1.1 }),
    pen.solid(pen.circle(-38, -15, 1.3)),
  ].join("");
};

/** Czechia: the astronomical clock of Prague, its dials on the tower. */
const czechia: NationalSymbol = (pen) => {
  const frame = pen.poly([[-34, 56], [34, 56], [34, -40], [0, -66], [-34, -40]]);
  const dial = pen.circle(0, -14, 26);
  const rings = pen.circle(0, -14, 18) + pen.circle(6, -20, 11);
  const ticks = Array.from({ length: 24 }, (_, i) => {
    const a = (i * 15 * Math.PI) / 180;
    return `M${pen.xy(24 * Math.cos(a), -14 + 24 * Math.sin(a))}L${pen.xy(20 * Math.cos(a), -14 + 20 * Math.sin(a))}`;
  }).join("");
  const hand = `M${pen.xy(0, -14)}L${pen.xy(14, -32)}`;
  const calendar = pen.circle(0, 36, 14);
  const spokes = Array.from({ length: 12 }, (_, i) => {
    const a = (i * 30 * Math.PI) / 180;
    return `M${pen.xy(0, 36)}L${pen.xy(14 * Math.cos(a), 36 + 14 * Math.sin(a))}`;
  }).join("");
  return [
    pen.engrave(frame, { angle: 0, spacing: 2.4, width: 0.4, outline: 1.2 }),
    pen.engrave(dial, { angle: 45, spacing: 1.6, width: 0.45, outline: 1.3 }),
    pen.solid(rings, pen.palette.bg),
    pen.line(rings + ticks, { width: 1 }),
    pen.line(hand, { width: 1.8 }),
    pen.solid(pen.circle(14, -32, 3), pen.palette.accent),
    pen.engrave(calendar, { angle: 0, spacing: 3, width: 0.35, outline: 1.1 }),
    pen.line(spokes, { width: 0.7 }),
  ].join("");
};

/** Estonia: the cornflower. */
const estonia: NationalSymbol = (pen) => {
  const centre: Pt = [0, -20];
  const florets = Array.from({ length: 10 }, (_, i) => {
    const a = ((i * 36 - 90) * Math.PI) / 180;
    const [x, y] = [centre[0] + 30 * Math.cos(a), centre[1] + 30 * Math.sin(a)];
    const [lx, ly] = [-Math.sin(a) * 5, Math.cos(a) * 5];
    return pen.poly([
      [centre[0] + 8 * Math.cos(a), centre[1] + 8 * Math.sin(a)],
      [x + lx, y + ly], [x + lx * 0.4 + Math.cos(a) * 5, y + ly * 0.4 + Math.sin(a) * 5], [x, y],
      [x - lx * 0.4 + Math.cos(a) * 5, y - ly * 0.4 + Math.sin(a) * 5], [x - lx, y - ly],
    ]);
  });
  const stem = limb(pen, [[0, -10, 3], [2, 26, 2.8], [0, 60, 2.6]]);
  const leaves = blade(pen, [1, 20], [-24, 44], 6) + blade(pen, [1, 32], [24, 54], 6);
  return [
    pen.engrave(stem, { angle: 90, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.engrave(leaves, { angle: 40, spacing: 1.6, width: 0.45, outline: 1 }),
    ...florets.map((d, i) => pen.engrave(d, { angle: i * 36, spacing: 1.6, width: 0.45, outline: 1 })),
    pen.engrave(pen.circle(centre[0], centre[1], 8), { angle: 45, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1 }),
  ].join("");
};

/** Georgia: a qvevri, the clay vessel set in the earth. */
const georgia: NationalSymbol = (pen) => {
  // Buried to its shoulders, as a qvevri is: the earth drawn over it, its mouth open above.
  const jar = pen.smooth([[-10, -40], [-26, -24], [-34, 4], [-30, 30], [-16, 46], [0, 52], [16, 46], [30, 30], [34, 4], [26, -24], [10, -40]]);
  const mouth = pen.smooth([[-12, -40], [0, -45], [12, -40], [0, -36]]);
  const earth = pen.smooth([[-62, -6], [0, -6], [62, -6], [58, 40], [30, 58], [0, 62], [-30, 58], [-58, 40]]);
  const vine = pen.smooth([[-52, -30], [-44, -40], [-34, -38], [-26, -46]], false);
  const grapes = Array.from({ length: 6 }, (_, i) => pen.circle(-46 + (i % 3) * 4 - Math.floor(i / 3) * 2, -32 + Math.floor(i / 3) * 4.4, 2)).join("");
  return [
    pen.engrave(jar, { angle: 70, spacing: 2, width: 0.45, outline: 1.3 }),
    pen.engrave(earth, { angle: 20, spacing: 2.2, color: pen.palette.ink, width: 0.45, outline: 0 }),
    pen.line(jar, { width: 0.8, opacity: 0.35 }),
    pen.line(`M${pen.xy(-62, -6)}L${pen.xy(62, -6)}`, { width: 1.2 }),
    pen.engrave(mouth, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.4, outline: 1 }),
    pen.line(vine, { width: 1.2 }),
    pen.solid(grapes, pen.palette.accent),
    pen.engrave(blade(pen, [-34, -42], [-24, -56], 9), { angle: 0, spacing: 1.4, width: 0.4, outline: 0.9 }),
  ].join("");
};

/** Hungary: the Parliament in Budapest, its dome over the Danube. */
const hungary: NationalSymbol = (pen) => {
  const body = pen.poly([[-60, 40], [60, 40], [60, 8], [-60, 8]]);
  const windows = Array.from({ length: 20 }, (_, i) => pen.poly([[-56 + i * 5.8, 32], [-54 + i * 5.8, 32], [-54 + i * 5.8, 18], [-56 + i * 5.8, 18]])).join("");
  const dome = pen.smooth([[-14, 8], [-14, -12], [-10, -26], [0, -32], [10, -26], [14, -12], [14, 8]]);
  const lantern = pen.poly([[-2, -32], [2, -32], [0, -52]]);
  const spires = [-50, -34, 34, 50].map((x) => pen.poly([[x - 3, 8], [x + 3, 8], [x, -16]])).join("");
  const pinnacles = [-26, 26].map((x) => pen.poly([[x - 4, 8], [x + 4, 8], [x + 4, -4], [x, -22], [x - 4, -4]])).join("");
  return [
    waves(pen, [48, 54, 60]),
    pen.engrave(body, { angle: 0, spacing: 2.6, width: 0.4, outline: 1.2 }),
    pen.solid(windows),
    pen.engrave(spires + pinnacles, { angle: 60, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.engrave(dome, { angle: 90, spacing: 2, width: 0.45, outline: 1.2 }),
    pen.engrave(lantern, { angle: 60, spacing: 1, color: pen.palette.ink, width: 0.4, outline: 1 }),
  ].join("");
};

/** Iceland: the puffin on its rock. */
const iceland: NationalSymbol = (pen) => {
  const body = pen.smooth([[-8, -30], [8, -32], [18, -20], [22, 4], [18, 26], [6, 36], [-10, 32], [-18, 12], [-16, -12]]);
  const breast = pen.smooth([[4, -18], [16, -12], [20, 6], [14, 26], [4, 30], [-2, 12], [0, -8]]);
  const face = pen.smooth([[-4, -30], [8, -34], [14, -26], [12, -16], [0, -16], [-6, -22]]);
  const beak = pen.poly([[12, -28], [28, -22], [26, -16], [12, -18]]);
  const stripes = `M${pen.xy(17, -27)}L${pen.xy(17, -17)}M${pen.xy(22, -25)}L${pen.xy(22, -17)}`;
  const feet = pen.poly([[0, 36], [12, 36], [16, 42], [-4, 42]]);
  const rock = pen.smooth([[-50, 58], [-44, 44], [-20, 40], [20, 40], [44, 46], [52, 58]]);
  return [
    pen.engrave(rock, { angle: 30, spacing: 2.2, color: pen.palette.ink, width: 0.45, outline: 1.1 }),
    pen.engrave(feet, { angle: 0, spacing: 1.2, color: pen.palette.accent, width: 0.5, outline: 0.9 }),
    pen.engrave(body, { angle: 45, spacing: 1.3, color: pen.palette.ink, width: 0.55, outline: 1.2 }),
    pen.solid(breast + face, pen.palette.bg),
    pen.line(breast + face, { width: 1 }),
    pen.engrave(beak, { angle: 0, spacing: 1.2, color: pen.palette.accent, width: 0.5, outline: 1 }),
    pen.line(stripes, { width: 0.9 }),
    pen.solid(pen.circle(6, -25, 1.6)),
  ].join("");
};

/** Malta: a luzzu, its bow painted with an eye. */
const malta: NationalSymbol = (pen) => {
  const hull = pen.smooth([[-50, 6], [-44, 24], [-20, 32], [24, 32], [44, 22], [52, 0], [56, -16], [48, -4], [30, 6], [-30, 8]]);
  const stripes = [14, 20, 26].map((y) => `M${pen.xy(-44, y)}Q${pen.xy(0, y + 6)} ${pen.xy(48, y - 6)}`).join("");
  const eye = pen.smooth([[30, 10], [36, 6], [42, 10], [36, 14]]);
  const stern = pen.poly([[-50, 6], [-56, -6], [-50, -4]]);
  return [
    waves(pen, [40, 46, 52]),
    pen.engrave(hull, { angle: 0, spacing: 3, width: 0.35, outline: 1.3 }),
    pen.line(stripes, { color: pen.palette.accent, width: 1.4 }),
    pen.solid(eye, pen.palette.bg),
    pen.line(eye, { width: 1 }),
    pen.solid(pen.circle(36, 10, 2)),
    pen.line(stern, { width: 1.4 }),
    pen.line(`M${pen.xy(-10, 8)}L${pen.xy(-10, -30)}M${pen.xy(-10, -30)}L${pen.xy(20, 6)}`, { width: 1.2 }),
  ].join("");
};

/** Moldova: the fortress of Soroca, a ring of towers on the Dniester. */
const moldova: NationalSymbol = (pen) => {
  const ring = pen.smooth([[-50, 44], [-50, 4], [50, 4], [50, 44]], false) + `L${pen.xy(-50, 44)}Z`;
  return [
    waves(pen, [52, 58]),
    pen.engrave(ring, { angle: 0, spacing: 2.2, width: 0.45, outline: 1.1 }),
    tower(pen, -46, 18, 46, -14, "cone", true),
    tower(pen, 46, 18, 46, -14, "cone", true),
    tower(pen, -16, 18, 46, -24, "cone", true),
    tower(pen, 16, 18, 46, -24, "cone", true),
    pen.solid(archOpening(pen, -5, 5, 46, 34), pen.palette.bg),
    pen.line(archOpening(pen, -5, 5, 46, 34), { width: 1 }),
  ].join("");
};

/** Montenegro: Sveti Stefan, the island town, and the causeway to it. */
const montenegro: NationalSymbol = (pen) => {
  const island = pen.smooth([[-40, 40], [-34, 20], [-14, 8], [10, 4], [30, 12], [42, 30], [44, 40]]);
  const houses = Array.from({ length: 11 }, (_, i) => {
    const x = -30 + i * 6.6;
    const top = 6 - 10 * Math.sin(((i + 0.5) / 11) * Math.PI);
    const base = 22 - 4 * Math.sin(((i + 0.5) / 11) * Math.PI);
    return pen.poly([[x, base], [x + 6, base], [x + 6, top], [x + 3, top - 3], [x, top]]);
  }).join("");
  const causeway = pen.poly([[-64, 42], [-36, 36], [-34, 40], [-64, 46]]);
  return [
    waves(pen, [48, 54, 60]),
    pen.engrave(island, { angle: 30, spacing: 2, color: pen.palette.ink, width: 0.45, outline: 1.1 }),
    pen.engrave(houses, { angle: 90, spacing: 2.2, width: 0.4, outline: 0.9 }),
    pen.engrave(causeway, { angle: 0, spacing: 1.4, width: 0.4, outline: 0.9 }),
  ].join("");
};

/** North Macedonia: the Stone Bridge of Skopje, arch after arch. */
const northMacedonia: NationalSymbol = (pen) => {
  const deck = pen.poly([[-64, -2], [64, -2], [64, 36], [-64, 36]]);
  const arches = [-56, -34, -12, 10, 32].map((x) => archOpening(pen, x + 2, x + 18, 36, 14)).join("");
  const parapet = `M${pen.xy(-64, -2)}L${pen.xy(64, -2)}M${pen.xy(-64, -6)}L${pen.xy(64, -6)}`;
  return [
    waves(pen, [42, 48, 54]),
    pen.engrave(deck, { angle: 0, spacing: 2.4, width: 0.45, outline: 1.2 }),
    pen.solid(arches, pen.palette.bg),
    pen.line(arches, { width: 1.1 }),
    pen.line(parapet, { width: 1.2 }),
  ].join("");
};

/** Romania: Bran Castle on its rock. */
const romania: NationalSymbol = (pen) => {
  const rock = pen.smooth([[-58, 58], [-50, 30], [-30, 16], [0, 12], [30, 18], [52, 32], [60, 58]]);
  return [
    pen.engrave(rock, { angle: 35, spacing: 2, color: pen.palette.ink, width: 0.45, outline: 1.1 }),
    wall(pen, -34, 34, 16, 26),
    tower(pen, -30, 14, 16, -30, "cone"),
    tower(pen, 26, 18, 16, -22, "cone", true),
    tower(pen, -2, 12, 16, -44, "cone"),
  ].join("");
};

/** Serbia: the fortress of Golubac, its towers climbing from the Danube. */
const serbia: NationalSymbol = (pen) => {
  const slope = pen.smooth([[-64, 50], [-40, 36], [-10, 16], [20, -6], [48, -28], [64, -36], [64, 58], [-64, 58]]);
  const curtain = pen.poly([[-46, 44], [-40, 30], [-8, 14], [22, -6], [46, -26], [50, -18], [26, 4], [-4, 24], [-36, 42]]);
  return [
    pen.engrave(slope, { angle: 30, spacing: 2.8, width: 0.4, outline: 1 }),
    waves(pen, [54, 60]),
    pen.engrave(curtain, { angle: 0, spacing: 2, width: 0.45, outline: 1 }),
    tower(pen, -42, 12, 46, 14, "cone"),
    tower(pen, -10, 12, 24, -12, "cone"),
    tower(pen, 22, 12, 4, -34, "cone"),
    tower(pen, 48, 14, -18, -58, "crenel"),
  ].join("");
};

/** Slovakia: Bratislava Castle, square with its four corner towers. */
const slovakia: NationalSymbol = (pen) => {
  const hill = pen.smooth([[-64, 58], [-54, 36], [-30, 24], [30, 24], [54, 36], [64, 58]]);
  const block = pen.poly([[-40, 24], [40, 24], [40, -20], [-40, -20]]);
  const windows = Array.from({ length: 3 }, (_, row) => Array.from({ length: 7 }, (_, i) => pen.poly([[-30 + i * 10, 14 - row * 12], [-26 + i * 10, 14 - row * 12], [-26 + i * 10, 8 - row * 12], [-30 + i * 10, 8 - row * 12]])).join("")).join("");
  const roof = pen.poly([[-42, -20], [42, -20], [34, -30], [-34, -30]]);
  return [
    pen.engrave(hill, { angle: 30, spacing: 2.6, width: 0.4, outline: 1.1 }),
    pen.engrave(block, { angle: 90, spacing: 5, width: 0.3, outline: 1.2 }),
    pen.solid(windows),
    pen.engrave(roof, { angle: 60, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1 }),
    ...[-40, 40].map((x) => tower(pen, x, 12, 24, -34, "flat")),
    ...[-40, 40].map((x) => pen.engrave(pen.poly([[x - 7, -34], [x + 7, -34], [x, -48]]), { angle: 60, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1 })),
  ].join("");
};

/** Slovenia: a Lipizzaner, the white horse of Lipica, its foreleg raised. */
const slovenia: NationalSymbol = (pen) => {
  // A horse in profile, neck arched and head held in, one foreleg lifted as in the school.
  const body = pen.smooth([
    [-50, -28], [-48, -20], [-40, -18], [-32, -22], [-26, -8], [-24, 6], [-14, 14], [10, 14], [24, 12], [32, 4], [34, -6], [28, -12],
    [10, -12], [-8, -14], [-16, -24], [-22, -38], [-30, -46], [-36, -46], [-40, -42], [-46, -36],
  ]);
  const ear = pen.poly([[-31, -45], [-28, -55], [-26, -44]]);
  const mane = pen.smooth([[-26, -44], [-18, -34], [-12, -22], [-8, -14], [-14, -18], [-20, -30]]);
  const raised = limb(pen, [[-20, 10, 6], [-30, 16, 4], [-36, 24, 3.4], [-34, 28, 3.6]]);
  const standing = limb(pen, [[-12, 12, 6], [-12, 34, 4], [-12, 54, 3.6]]);
  const hind = limb(pen, [[20, 10, 8], [24, 28, 5], [20, 40, 3.6], [20, 54, 3.6]]) + limb(pen, [[28, 8, 7], [32, 26, 4.6], [28, 40, 3.4], [29, 54, 3.4]]);
  const tail = pen.smooth([[33, -6], [40, 2], [42, 16], [40, 28]], false);
  return [
    ground(pen, -56, 56, 56),
    pen.line(tail, { width: 3.4 }),
    pen.engrave(hind + raised + standing, { angle: 90, spacing: 3, width: 0.35, outline: 1.1 }),
    pen.engrave(body, { angle: 20, spacing: 4, width: 0.35, outline: 1.3 }),
    pen.engrave(ear, { angle: 0, spacing: 1.2, width: 0.35, outline: 0.9 }),
    pen.engrave(mane, { angle: 60, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 0.9 }),
    pen.solid(pen.circle(-38, -34, 1.4)),
    pen.solid(pen.circle(-48, -24, 1)),
  ].join("");
};

/** Liechtenstein: Vaduz Castle, high on its cliff. */
const liechtenstein: NationalSymbol = (pen) => {
  const cliff = pen.smooth([[-64, 58], [-56, 20], [-40, 0], [-10, -6], [24, -4], [48, 10], [64, 40], [64, 58]]);
  const trees = [-54, -44, 50, 58].map((x) => pen.poly([[x - 5, 44], [x + 5, 44], [x, 30]])).join("");
  return [
    pen.engrave(cliff, { angle: 30, spacing: 2.2, color: pen.palette.ink, width: 0.45, outline: 1.1 }),
    wall(pen, -34, 30, -4, 20),
    tower(pen, -6, 20, -4, -48, "flat"),
    pen.engrave(pen.poly([[-18, -48], [6, -48], [-6, -62]]), { angle: 60, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1 }),
    tower(pen, 26, 12, -4, -30, "cone", true),
    pen.engrave(trees, { angle: 60, spacing: 1.4, width: 0.45, outline: 0.9 }),
  ].join("");
};

/** Latvia: the ox-eye daisy. */
const latvia: NationalSymbol = (pen) => {
  const centre: Pt = [0, -18];
  const petals = Array.from({ length: 20 }, (_, i) => {
    const a = (i * 18 * Math.PI) / 180;
    return blade(pen, [centre[0] + 9 * Math.cos(a), centre[1] + 9 * Math.sin(a)], [centre[0] + 38 * Math.cos(a), centre[1] + 38 * Math.sin(a)], 7, 0.55);
  });
  const stem = limb(pen, [[0, -6, 3], [2, 26, 2.8], [0, 60, 2.6]]);
  return [
    pen.engrave(stem, { angle: 90, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.engrave(blade(pen, [1, 30], [-22, 44], 7) + blade(pen, [1, 40], [22, 52], 7), { angle: 30, spacing: 1.6, width: 0.45, outline: 1 }),
    ...petals.map((d) => pen.engrave(d, { angle: 90, spacing: 6, width: 0.2, outline: 1 })),
    pen.engrave(pen.circle(centre[0], centre[1], 10), { angle: 45, spacing: 1.2, color: pen.palette.accent, width: 0.55, outline: 1.1 }),
  ].join("");
};

/** Lithuania: Trakai Island Castle, its keep over the lake. */
const lithuania: NationalSymbol = (pen) => [
  waves(pen, [48, 54, 60]),
  wall(pen, -54, 50, 44, 22),
  tower(pen, -54, 12, 44, 8, "cone", true),
  tower(pen, 50, 12, 44, 8, "cone", true),
  tower(pen, 6, 22, 44, -34, "flat"),
  pen.engrave(pen.poly([[-7, -34], [19, -34], [6, -56]]), { angle: 60, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1 }),
  tower(pen, -20, 14, 44, -8, "cone"),
].join("");

/** Luxembourg: the Adolphe Bridge, its great arch across the valley. */
const luxembourg: NationalSymbol = (pen) => {
  const bridge = `M${pen.xy(-64, -16)}L${pen.xy(64, -16)}L${pen.xy(64, 50)}L${pen.xy(46, 50)}Q${pen.xy(46, -2)} ${pen.xy(0, -4)}Q${pen.xy(-46, -2)} ${pen.xy(-46, 50)}L${pen.xy(-64, 50)}Z`;
  const spandrels = [-38, -26, -14, 14, 26, 38].map((x) => archOpening(pen, x - 3, x + 3, x < 0 ? -6 + Math.abs(x + 26) * 0.3 : -6 + Math.abs(x - 26) * 0.3, -10)).join("");
  const valley = pen.smooth([[-46, 58], [-30, 48], [0, 46], [30, 48], [46, 58]]);
  return [
    pen.engrave(valley, { angle: 20, spacing: 2.4, width: 0.4, outline: 1 }),
    pen.engrave(bridge, { angle: 0, spacing: 2.4, width: 0.45, outline: 1.3 }),
    pen.solid(spandrels, pen.palette.bg),
    pen.line(spandrels, { width: 0.8 }),
    pen.line(`M${pen.xy(-64, -20)}L${pen.xy(64, -20)}`, { width: 1.2 }),
  ].join("");
};

export const EUROPE_REST_SYMBOLS: Readonly<Record<string, NationalSymbol>> = {
  al: albania,
  am: armenia,
  az: azerbaijan,
  by: belarus,
  ba: bosnia,
  bg: bulgaria,
  hr: croatia,
  cy: cyprus,
  cz: czechia,
  ee: estonia,
  ge: georgia,
  hu: hungary,
  is: iceland,
  mt: malta,
  md: moldova,
  me: montenegro,
  mk: northMacedonia,
  ro: romania,
  rs: serbia,
  sk: slovakia,
  si: slovenia,
  li: liechtenstein,
  lv: latvia,
  lt: lithuania,
  lu: luxembourg,
};
