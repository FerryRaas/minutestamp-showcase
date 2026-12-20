import { ground, type NationalSymbol, type Pen } from "@/lib/certificate/themes/designs/national/kit";
import { limbPoints } from "@/lib/certificate/themes/engrave";

// The rest of the Americas and the Caribbean.
// Where a flag or arms carries the first thing that
// comes to mind, something else of the country's is drawn: Dominica's parrot, Grenada's
// nutmeg, Guatemala's quetzal, Guyana's lily and hoatzin, Bolivia's llama, Nicaragua's
// volcanoes. Saint Lucia's flag only evokes the Pitons, so they are drawn.

type Pt = readonly [number, number];

const limb = (pen: Pen, points: (readonly [number, number, number])[]) => pen.poly(limbPoints(points));

function blade(pen: Pen, base: Pt, tip: Pt, width: number, point = 0.5): string {
  const [dx, dy] = [tip[0] - base[0], tip[1] - base[1]];
  const length = Math.hypot(dx, dy) || 1;
  const [nx, ny] = [-dy / length, dx / length];
  const mid: Pt = [base[0] + dx * point, base[1] + dy * point];
  return pen.smooth([base, [mid[0] + (nx * width) / 2, mid[1] + (ny * width) / 2], tip, [mid[0] - (nx * width) / 2, mid[1] - (ny * width) / 2]]);
}

const waves = (pen: Pen, ys: readonly number[], from = -62, to = 62) =>
  pen.line(
    ys.map((y) => pen.smooth(Array.from({ length: 10 }, (_, j): [number, number] => [from + (j * (to - from)) / 9, y + (j % 2 === 0 ? 0 : 2.2)]), false)).join(""),
    { color: pen.palette.accent, width: 1 },
  );

const ellipse = (pen: Pen, cx: number, cy: number, rx: number, ry: number, count = 24) =>
  pen.smooth(Array.from({ length: count }, (_, i): [number, number] => {
    const a = (2 * Math.PI * i) / count;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  }));

/** A bird's wing or tail as feathers fanned from a root. */
function feathers(pen: Pen, root: Pt, from: number, to: number, length: number, count: number, width: number): string {
  return Array.from({ length: count }, (_, i) => {
    const a = ((from + ((to - from) * i) / Math.max(1, count - 1)) * Math.PI) / 180;
    return blade(pen, root, [root[0] + length * Math.cos(a), root[1] + length * Math.sin(a)], width, 0.6);
  }).join("");
}

/** A waterfall's curtain: the lines of water between two edges, top to bottom. */
function curtain(pen: Pen, left: number, right: number, top: number, bottom: number, step: number): string {
  const count = Math.max(2, Math.round((right - left) / step));
  return Array.from({ length: count + 1 }, (_, i) => {
    const x = left + ((right - left) * i) / count;
    return `M${pen.xy(x, top)}C${pen.xy(x, top + 6)} ${pen.xy(x + 0.4, bottom - 8)} ${pen.xy(x + 0.6, bottom - (i % 3) * 2)}`;
  }).join("");
}

/** Half the drawing's width at height y: a scene that fills the round, not a box. */
const span = (y: number, r = 66) => Math.sqrt(Math.max(0, r ** 2 - y ** 2));

/** A mass of foliage: an outline swelling in rounded lobes. */
function foliage(pen: Pen, cx: number, cy: number, rx: number, ry: number, lobes: number): string {
  return pen.smooth(Array.from({ length: lobes * 4 }, (_, i): [number, number] => {
    const a = (2 * Math.PI * i) / (lobes * 4);
    const swell = 1 + 0.14 * Math.abs(Math.sin((lobes * a) / 2));
    return [cx + rx * swell * Math.cos(a), cy + ry * swell * Math.sin(a)];
  }));
}

/** A forest's edge as a run of rounded crowns, from `from` to `to`, `depth` deep. */
function forest(pen: Pen, y: number, from: number, to: number, depth: number, phase = 0): string {
  const count = Math.max(1, Math.round((to - from) / 12));
  const width = (to - from) / count;
  const radius = Math.round(width * 0.6 * pen.k * 100) / 100;
  const crowns = Array.from({ length: count }, (_, i) => `A${radius} ${radius} 0 0 1 ${pen.xy(from + (i + 1) * width, y - 2 * Math.abs(Math.sin((i + 1) * 1.3 + phase)))}`).join("");
  return `M${pen.xy(from, y + depth)}L${pen.xy(from, y)}${crowns}L${pen.xy(to, y + depth)}Z`;
}

/** Antigua and Barbuda: the magnificent frigatebird, its red throat pouch puffed out. */
const antigua: NationalSymbol = (pen) => {
  const body = pen.smooth([[-18, 0], [-4, -6], [14, -4], [26, 4], [22, 12], [4, 14], [-12, 12], [-22, 8]]);
  const head = pen.smooth([[-18, -2], [-24, -10], [-32, -10], [-36, -4], [-30, 2], [-22, 6]]);
  const beak = limb(pen, [[-34, -6, 3], [-48, -2, 2], [-56, 2, 1.2]]);
  const hook = `M${pen.xy(-56, 2)}Q${pen.xy(-58, 5)} ${pen.xy(-55, 6)}`;
  const pouch = pen.smooth([[-26, 4], [-34, 10], [-36, 22], [-28, 30], [-18, 26], [-16, 14]]);
  const wingUp = pen.smooth([[-6, -4], [-12, -24], [-24, -44], [-36, -58], [-20, -50], [0, -34], [14, -10]]);
  const wingBack = pen.smooth([[6, -4], [22, -22], [44, -36], [60, -40], [48, -26], [26, -6]]);
  const tail = pen.poly([[24, 6], [48, 22], [46, 26], [28, 14]]) + pen.poly([[24, 8], [44, 32], [40, 34], [22, 14]]);
  const perch = limb(pen, [[-50, 48, 4], [0, 42, 4.4], [50, 48, 3.6]]);
  const feet = `M${pen.xy(-6, 14)}L${pen.xy(-8, 42)}M${pen.xy(4, 14)}L${pen.xy(4, 42)}`;
  return [
    pen.engrave(perch, { angle: 0, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.line(feet, { width: 1.3 }),
    pen.engrave(wingBack, { angle: 30, spacing: 1.3, color: pen.palette.ink, width: 0.5, outline: 1.1 }),
    pen.engrave(tail, { angle: 30, spacing: 1.3, color: pen.palette.ink, width: 0.5, outline: 1 }),
    pen.engrave(body, { angle: 30, spacing: 1.3, color: pen.palette.ink, width: 0.5, outline: 1.2 }),
    pen.engrave(wingUp, { angle: -30, spacing: 1.3, color: pen.palette.ink, width: 0.5, outline: 1.1 }),
    pen.engrave(pouch, { angle: 70, spacing: 1.3, width: 0.55, outline: 1.2 }),
    pen.engrave(head, { angle: 30, spacing: 1.3, color: pen.palette.ink, width: 0.5, outline: 1.1 }),
    pen.engrave(beak, { angle: 0, spacing: 1.2, width: 0.4, outline: 1 }),
    pen.line(hook, { width: 1.1 }),
    pen.solid(pen.circle(-29, -5, 1.4), pen.palette.bg),
  ].join("");
};

/** The Bahamas: the red and white lighthouse of Hope Town, over the sea. */
const bahamas: NationalSymbol = (pen) => {
  const tower = pen.poly([[-12, 40], [12, 40], [7, -30], [-7, -30]]);
  const bands = [30, 10, -10].map((y) => {
    const half = (yy: number) => 12 - ((40 - yy) / 70) * 5;
    return pen.poly([[-half(y), y], [half(y), y], [half(y - 10), y - 10], [-half(y - 10), y - 10]]);
  }).join("");
  const gallery = pen.poly([[-12, -30], [12, -30], [12, -34], [-12, -34]]);
  const lantern = pen.poly([[-7, -34], [7, -34], [7, -46], [-7, -46]]);
  const cap = pen.poly([[-9, -46], [9, -46], [0, -56]]);
  const rails = [-9, -4, 1, 6].map((x) => `M${pen.xy(x, -30)}L${pen.xy(x, -34)}`).join("");
  const beams = `M${pen.xy(-10, -40)}L${pen.xy(-58, -52)}M${pen.xy(-10, -40)}L${pen.xy(-58, -30)}M${pen.xy(10, -40)}L${pen.xy(58, -52)}M${pen.xy(10, -40)}L${pen.xy(58, -30)}`;
  const keeper = pen.poly([[12, 40], [34, 40], [34, 24], [12, 24]]) + pen.poly([[10, 24], [36, 24], [23, 14]]);
  const shore = pen.smooth([[-62, 44], [-30, 38], [0, 40], [40, 38], [62, 44], [62, 50], [-62, 50]]);
  return [
    pen.line(beams, { color: pen.palette.accent, width: 0.9, opacity: 0.7 }),
    pen.engrave(shore, { angle: 20, spacing: 1.6, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.engrave(keeper, { angle: 90, spacing: 2.4, width: 0.4, outline: 1 }),
    pen.engrave(tower, { angle: 90, spacing: 4, width: 0.3, outline: 1.2 }),
    pen.engrave(bands, { angle: 45, spacing: 1.2, color: pen.palette.accent, width: 0.6, outline: 0.9 }),
    pen.engrave(gallery, { angle: 0, spacing: 1, color: pen.palette.ink, width: 0.4, outline: 0.9 }),
    pen.line(rails, { width: 0.9 }),
    pen.engrave(lantern, { angle: 90, spacing: 2, color: pen.palette.accent, width: 0.5, outline: 1 }),
    pen.engrave(cap, { angle: 45, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1 }),
    waves(pen, [54, 60], -50, 50),
  ].join("");
};

/** Barbados: a flying fish, gliding over the waves on its long fins. */
const barbados: NationalSymbol = (pen) => {
  const body = pen.smooth([[-50, 0], [-40, -6], [-10, -8], [20, -6], [40, -2], [48, 0], [40, 4], [20, 6], [-10, 7], [-40, 5]]);
  const upper = pen.smooth([[-18, -6], [-4, -34], [18, -50], [30, -44], [22, -26], [6, -6]]);
  const lower = pen.smooth([[-14, 4], [0, 22], [18, 30], [22, 24], [12, 12], [4, 5]]);
  const tail = pen.poly([[44, 0], [62, -16], [56, 0], [64, 18]]);
  const rays = [0.25, 0.45, 0.65, 0.85].map((t) => `M${pen.xy(-6, -6)}L${pen.xy(-4 + t * 30, -8 - t * 40)}`).join("") + [0.3, 0.6, 0.9].map((t) => `M${pen.xy(-2, 5)}L${pen.xy(4 + t * 16, 8 + t * 20)}`).join("");
  return [
    waves(pen, [30, 38, 46]),
    pen.engrave(lower, { angle: 60, spacing: 2.4, width: 0.4, outline: 1 }),
    pen.engrave(tail, { angle: 0, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.engrave(body, { angle: 0, spacing: 1.3, color: pen.palette.ink, width: 0.5, outline: 1.2 }),
    pen.line(`M${pen.xy(-40, 1)}Q${pen.xy(0, 4)} ${pen.xy(40, 1)}`, { color: pen.palette.bg, width: 1 }),
    pen.engrave(upper, { angle: 60, spacing: 2.4, width: 0.4, outline: 1.1 }),
    pen.line(rays, { width: 0.7 }),
    pen.solid(pen.circle(-42, -1, 1.8), pen.palette.bg),
    pen.solid(pen.circle(-42, -1, 0.8)),
  ].join("");
};

/** Belize: the keel-billed toucan on its branch. */
const belize: NationalSymbol = (pen) => {
  const body = pen.smooth([[-6, -20], [8, -18], [16, 0], [16, 22], [8, 36], [-4, 34], [-10, 16], [-12, -4]]);
  const bib = pen.smooth([[-8, -18], [4, -20], [8, -8], [0, 0], [-10, -4]]);
  const bill = pen.smooth([[-6, -24], [-24, -30], [-46, -30], [-60, -22], [-46, -16], [-24, -12], [-8, -12]]);
  const ridge = `M${pen.xy(-8, -18)}Q${pen.xy(-34, -24)} ${pen.xy(-58, -22)}`;
  const tail = pen.poly([[8, 32], [18, 58], [10, 60], [0, 34]]);
  const branch = limb(pen, [[-60, 36, 4], [0, 34, 4.6], [60, 30, 4]]);
  const leaves = blade(pen, [30, 30], [54, 14], 10) + blade(pen, [40, 31], [58, 40], 9) + blade(pen, [-40, 35], [-58, 22], 9);
  return [
    pen.engrave(leaves, { angle: 30, spacing: 1.6, width: 0.4, outline: 0.9 }),
    pen.engrave(branch, { angle: 0, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.engrave(tail, { angle: 70, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.engrave(body, { angle: 70, spacing: 1.2, color: pen.palette.ink, width: 0.5, outline: 1.3 }),
    pen.engrave(bib, { angle: 0, spacing: 2.4, width: 0.4, outline: 1 }),
    pen.engrave(bill, { angle: 90, spacing: 1.6, width: 0.5, outline: 1.3 }),
    pen.line(ridge, { width: 0.8 }),
    pen.line(`M${pen.xy(-40, -30)}L${pen.xy(-40, -16)}M${pen.xy(-24, -30)}L${pen.xy(-24, -13)}`, { color: pen.palette.ink, width: 1.4 }),
    pen.solid(pen.circle(-2, -22, 3), pen.palette.accent),
    pen.solid(pen.circle(-2, -22, 1.3)),
  ].join("");
};

/** Bolivia: the siku, the panpipes of the Andes, bound in two ranks. */
const bolivia: NationalSymbol = (pen) => {
  const pipes = (x0: number, count: number, longest: number, top: number) => Array.from({ length: count }, (_, i) => {
    const x = x0 + i * 8;
    const bottom = top + longest - i * (longest * 0.08);
    return pen.poly([[x - 3.4, top], [x + 3.4, top], [x + 3.4, bottom], [x - 3.4, bottom]]);
  }).join("");
  const back = pipes(-22, 6, 76, -46);
  const front = pipes(-30, 7, 94, -42);
  const binding = [-32, -24].map((y) => pen.poly([[-36, y], [22, y], [22, y + 3], [-36, y + 3]])).join("");
  const mouths = Array.from({ length: 7 }, (_, i) => pen.circle(-30 + i * 8, -42, 2)).join("");
  const cord = pen.smooth([[22, -30], [32, -26], [38, -14], [36, 0]], false);
  const pompom = pen.circle(36, 4, 5);
  return [
    pen.engrave(back, { angle: 90, spacing: 1.4, color: pen.palette.ink, width: 0.4, outline: 0.9 }),
    pen.engrave(front, { angle: 90, spacing: 1.8, width: 0.45, outline: 1 }),
    pen.solid(mouths),
    pen.engrave(binding, { angle: 45, spacing: 1, color: pen.palette.accent, width: 0.5, outline: 0.9 }),
    pen.line(cord, { color: pen.palette.accent, width: 1.4 }),
    pen.engrave(pompom, { angle: 45, spacing: 1, color: pen.palette.accent, width: 0.5, outline: 0.9 }),
  ].join("");
};

/** Chile: the granite towers of Torres del Paine over their lake. */
const chile: NationalSymbol = (pen) => {
  // Three sheer spires of granite, broken at their tops, over the snowy shoulders of the
  // massif, and the lake below.
  const spire = (x: number, top: number, width: number, seed: number) => pen.poly([
    [x - width, 0], [x - width * 0.85, -20], [x - width * 0.6, top + 14], [x - width * 0.4, top + 4 + seed], [x - width * 0.15, top + 8],
    [x, top], [x + width * 0.25, top + 6 - seed], [x + width * 0.5, top + 3], [x + width * 0.7, top + 16], [x + width * 0.9, -18], [x + width, 0],
  ]);
  const spires = spire(-22, -50, 10, 2) + spire(0, -60, 11, -1) + spire(21, -48, 10, 1);
  const shoulders = pen.smooth([[-64, 22], [-46, 4], [-30, -4], [0, -2], [30, -6], [48, 6], [64, 22]]);
  const snow = pen.smooth([[-46, 4], [-30, -4], [-20, 0], [-34, 6]]) + pen.smooth([[30, -6], [48, 6], [36, 6], [26, 0]]);
  const lake = pen.poly([[-64, 24], [64, 24], [60, 44], [-60, 44]]);
  const reflect = [-22, 0, 20].map((x) => `M${pen.xy(x, 28)}L${pen.xy(x + 1, 40)}`).join("");
  return [
    pen.engrave(spires, { angle: 80, spacing: 1.3, color: pen.palette.ink, width: 0.45, outline: 1.2 }),
    pen.engrave(shoulders, { angle: 30, spacing: 2.8, width: 0.4, outline: 1.1 }),
    pen.solid(snow, pen.palette.bg),
    pen.line(snow, { width: 0.8 }),
    pen.engrave(lake, { angle: 0, spacing: 2.2, width: 0.35, outline: 0 }),
    pen.line(reflect, { color: pen.palette.ink, width: 1.2, opacity: 0.6 }),
    ground(pen, -60, 60, 46),
  ].join("");
};

/** Colombia: the wax palms of the Cocora valley, the tallest palms there are. */
const colombia: NationalSymbol = (pen) => {
  const hills = pen.smooth([[-64, 20], [-40, 0], [-14, 12], [14, -6], [40, 8], [64, -2], [64, 50], [-64, 50]]);
  const palm = (x: number, top: number, size: number) => {
    const trunk = limb(pen, [[x, 50, 3.4], [x + 1, (50 + top) / 2, 2.6], [x, top, 2.2]]);
    const fronds = [200, 230, 260, 290, 320, 350, 170].map((degrees) => {
      const a = (degrees * Math.PI) / 180;
      const tip: Pt = [x + size * Math.cos(a), top + size * 0.7 * Math.sin(a) + size * 0.45];
      return blade(pen, [x, top], tip, size * 0.2, 0.4);
    }).join("");
    return pen.engrave(trunk, { angle: 0, spacing: 1.1, color: pen.palette.ink, width: 0.4, outline: 0.9 }) + pen.engrave(fronds, { angle: 30, spacing: 1.2, width: 0.4, outline: 0.8 });
  };
  return [
    pen.engrave(hills, { angle: 20, spacing: 3, width: 0.35, outline: 1 }),
    palm(-40, -30, 16), palm(-6, -58, 18), palm(22, -40, 16), palm(46, -16, 12),
    ground(pen, -62, 62, 52),
  ].join("");
};

/** Costa Rica: the painted oxcart, its wheel a star of colour. */
const costaRica: NationalSymbol = (pen) => {
  const bed = pen.poly([[-50, -20], [30, -20], [30, 6], [-50, 6]]);
  const panels = [-38, -18, 2, 20].map((x) => pen.smooth([[x - 6, -13], [x, -17], [x + 6, -13], [x, -9]])).join("");
  const wheel = pen.circle(-6, 22, 28);
  const hub = pen.circle(-6, 22, 5);
  const petals = Array.from({ length: 12 }, (_, i) => {
    const a = (2 * Math.PI * i) / 12;
    return blade(pen, [-6 + 6 * Math.cos(a), 22 + 6 * Math.sin(a)], [-6 + 24 * Math.cos(a), 22 + 24 * Math.sin(a)], 6);
  }).join("");
  const pole = limb(pen, [[30, -6, 3.4], [62, -14, 2.8]]);
  return [
    ground(pen, -62, 62, 52),
    pen.engrave(pole, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.4, outline: 0.9 }),
    pen.engrave(bed, { angle: 0, spacing: 2.4, width: 0.4, outline: 1.2 }),
    pen.engrave(panels, { angle: 45, spacing: 1.2, color: pen.palette.accent, width: 0.5, outline: 0.9 }),
    pen.engrave(wheel, { angle: 0, spacing: 3.4, width: 0.3, outline: 1.4 }),
    pen.engrave(petals, { angle: 45, spacing: 1.2, color: pen.palette.accent, width: 0.5, outline: 0.9 }),
    pen.line(pen.circle(-6, 22, 24), { width: 0.8 }),
    pen.engrave(hub, { angle: 0, spacing: 1, color: pen.palette.ink, width: 0.4, outline: 1 }),
  ].join("");
};

/** Cuba: the Morro, the castle and lighthouse at the mouth of Havana's harbour. */
const cuba: NationalSymbol = (pen) => {
  const rock = pen.smooth([[-64, 30], [-40, 18], [-10, 14], [20, 18], [40, 26], [64, 30], [64, 44], [-64, 44]]);
  const walls = pen.poly([[-50, 18], [36, 18], [30, -2], [-44, -2]]);
  const crenels = Array.from({ length: 10 }, (_, i) => pen.poly([[-42 + i * 8, -2], [-38 + i * 8, -2], [-38 + i * 8, -6], [-42 + i * 8, -6]])).join("");
  const tower = pen.poly([[-2, -2], [12, -2], [10, -40], [0, -40]]);
  const lantern = pen.poly([[-1, -40], [11, -40], [9, -50], [1, -50]]) + pen.poly([[-2, -50], [12, -50], [5, -56]]);
  const beams = `M${pen.xy(12, -46)}L${pen.xy(54, -58)}M${pen.xy(12, -44)}L${pen.xy(54, -32)}`;
  return [
    pen.line(beams, { color: pen.palette.accent, width: 0.9, opacity: 0.7 }),
    pen.engrave(rock, { angle: 30, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1.1 }),
    pen.engrave(walls, { angle: 0, spacing: 2.4, width: 0.4, outline: 1.2 }),
    pen.engrave(crenels, { angle: 0, spacing: 1, width: 0.4, outline: 0.8 }),
    pen.engrave(tower, { angle: 90, spacing: 2.4, width: 0.4, outline: 1.1 }),
    pen.engrave(lantern, { angle: 90, spacing: 1.2, color: pen.palette.accent, width: 0.5, outline: 1 }),
    waves(pen, [50, 57]),
  ].join("");
};

/** Dominica: the twin falls of Trafalgar in the rainforest. */
const dominica: NationalSymbol = (pen) => {
  // A dark wall of rock with its two falls, the rainforest crowding in on both sides and
  // over the top, and the pools below.
  const cliff = pen.poly([[-40, -36], [36, -38], [40, 36], [-42, 36]]);
  const woods = foliage(pen, -48, -4, 18, 46, 7) + foliage(pen, 48, -6, 18, 46, 7) + foliage(pen, 0, -44, 44, 10, 8);
  const pools = pen.smooth([[-58, 36], [-30, 32], [0, 36], [30, 32], [58, 36], [54, 50], [-54, 50]]);
  const rocks = [[-8, 42], [8, 44], [30, 42]].map(([x, y]) => ellipse(pen, x, y, 7, 3.4)).join("");
  return [
    pen.engrave(cliff, { angle: 70, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 0 }),
    pen.solid(pen.poly([[-30, -34], [-18, -34], [-14, 36], [-34, 36]]) + pen.poly([[14, -34], [22, -34], [26, 36], [10, 36]]), pen.palette.bg),
    pen.line(curtain(pen, -29, -19, -34, 34, 2.4) + curtain(pen, 15, 21, -34, 34, 2.4), { color: pen.palette.accent, width: 0.9 }),
    pen.engrave(woods, { angle: 45, spacing: 1.6, width: 0.4, outline: 1 }),
    pen.engrave(pools, { angle: 0, spacing: 3, width: 0.35, outline: 1 }),
    pen.engrave(rocks, { angle: 30, spacing: 1.2, color: pen.palette.ink, width: 0.4, outline: 0.9 }),
  ].join("");
};

/** The Dominican Republic: the tambora drum and the güira of merengue. */
const dominicanRepublic: NationalSymbol = (pen) => {
  const drum = pen.poly([[-46, -16], [-2, -16], [-2, 26], [-46, 26]]);
  const heads = ellipse(pen, -46, 5, 6, 21) + ellipse(pen, -2, 5, 6, 21);
  const lacing = Array.from({ length: 6 }, (_, i) => `M${pen.xy(-44 + i * 7.4, -14)}L${pen.xy(-40 + i * 7.4, 24)}M${pen.xy(-40 + i * 7.4, -14)}L${pen.xy(-44 + i * 7.4, 24)}`).join("");
  const guira = pen.smooth([[14, -40], [28, -46], [40, -38], [42, 20], [36, 34], [22, 36], [16, 24]]);
  const dimples = Array.from({ length: 24 }, (_, i) => pen.circle(20 + (i % 4) * 6, -34 + Math.floor(i / 4) * 10, 0.9)).join("");
  const handle = pen.poly([[24, -46], [32, -46], [30, -58], [26, -58]]);
  const scraper = limb(pen, [[46, 12, 2], [60, -30, 1.6]]) + limb(pen, [[60, -30, 5], [62, -38, 4]]);
  return [
    ground(pen, -60, 60, 42),
    pen.engrave(drum, { angle: 0, spacing: 2.6, width: 0.4, outline: 1.2 }),
    pen.line(lacing, { color: pen.palette.ink, width: 0.9 }),
    pen.engrave(heads, { angle: 90, spacing: 2, width: 0.4, outline: 1.2 }),
    pen.engrave(handle, { angle: 90, spacing: 1.2, color: pen.palette.ink, width: 0.4, outline: 0.9 }),
    pen.engrave(guira, { angle: 0, spacing: 3.4, width: 0.3, outline: 1.2 }),
    pen.solid(dimples),
    pen.engrave(scraper, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.4, outline: 0.9 }),
  ].join("");
};

/** Ecuador: a giant tortoise of the Galápagos, its domed shell in plates. */
const ecuador: NationalSymbol = (pen) => {
  const shell = pen.smooth([[-44, 20], [-40, -4], [-24, -22], [0, -28], [24, -22], [40, -4], [44, 20]], false) + "Z";
  const plates = [
    [0, -12], [-20, -8], [20, -8], [-32, 8], [-10, 6], [10, 6], [32, 8],
  ].map(([x, y]) => pen.smooth([[x - 8, y], [x - 5, y - 7], [x + 5, y - 7], [x + 8, y], [x + 5, y + 7], [x - 5, y + 7]])).join("");
  const neck = limb(pen, [[-38, 14, 9], [-50, 4, 7], [-56, -8, 6]]);
  const head = pen.smooth([[-52, -12], [-60, -16], [-66, -10], [-62, -4], [-54, -4]]);
  const leg = (x: number) => limb(pen, [[x, 18, 11], [x, 34, 10]]);
  return [
    ground(pen, -62, 62, 38),
    pen.engrave(leg(-30) + leg(30), { angle: 0, spacing: 1.3, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.engrave(neck, { angle: 30, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.engrave(head, { angle: 30, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1.1 }),
    pen.engrave(shell, { angle: 60, spacing: 2.6, width: 0.4, outline: 1.3 }),
    pen.engrave(plates, { angle: 0, spacing: 1.3, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.line(`M${pen.xy(-44, 20)}L${pen.xy(44, 20)}`, { width: 1.3 }),
    pen.solid(pen.circle(-60, -11, 1.1), pen.palette.bg),
  ].join("");
};

/** El Salvador: the torogoz, its tail feathers bare to the two rackets at their tips. */
const elSalvador: NationalSymbol = (pen) => {
  const body = pen.smooth([[-10, -20], [6, -18], [14, -2], [12, 18], [2, 26], [-8, 20], [-14, 2]]);
  const head = pen.smooth([[-10, -20], [-16, -32], [-28, -34], [-36, -28], [-30, -20], [-18, -14]]);
  const beak = pen.poly([[-34, -30], [-50, -24], [-34, -24]]);
  const brow = pen.smooth([[-30, -34], [-20, -36], [-12, -30]], false);
  const mask = pen.smooth([[-34, -27], [-24, -28], [-16, -24], [-26, -22]]);
  const shafts = `M${pen.xy(6, 22)}Q${pen.xy(14, 40)} ${pen.xy(18, 50)}M${pen.xy(4, 22)}Q${pen.xy(10, 40)} ${pen.xy(12, 52)}`;
  const rackets = pen.smooth([[16, 48], [22, 50], [22, 60], [16, 60]]) + pen.smooth([[9, 50], [15, 52], [15, 62], [9, 62]]);
  const branch = limb(pen, [[-58, 24, 4], [0, 22, 4.4], [56, 18, 3.6]]);
  return [
    pen.engrave(branch, { angle: 0, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.line(shafts, { width: 1 }),
    pen.engrave(rackets, { angle: 60, spacing: 1, color: pen.palette.accent, width: 0.5, outline: 0.9 }),
    pen.engrave(body, { angle: 60, spacing: 1.6, width: 0.45, outline: 1.2 }),
    pen.engrave(head, { angle: 60, spacing: 1.6, width: 0.45, outline: 1.2 }),
    pen.line(brow, { color: pen.palette.accent, width: 2 }),
    pen.solid(mask),
    pen.engrave(beak, { angle: 0, spacing: 1, color: pen.palette.ink, width: 0.4, outline: 0.9 }),
    pen.solid(pen.circle(-24, -27, 1.3), pen.palette.accent),
  ].join("");
};

/** Grenada: the Carenage of St. George's, its houses stepped up from the harbour. */
const grenada: NationalSymbol = (pen) => {
  const hill = pen.smooth([[-64, 20], [-44, -20], [-10, -40], [20, -34], [48, -16], [64, 4], [64, 20]]);
  const house = (x: number, y: number, w: number) => pen.poly([[x - w / 2, y], [x + w / 2, y], [x + w / 2, y - 8], [x - w / 2, y - 8]]);
  const roof = (x: number, y: number, w: number) => pen.poly([[x - w / 2 - 2, y - 8], [x + w / 2 + 2, y - 8], [x + w / 2 - 2, y - 14], [x - w / 2 + 2, y - 14]]);
  const spots: [number, number, number][] = [[-44, 16, 12], [-28, 12, 12], [-12, 6, 12], [4, 2, 12], [20, 6, 12], [36, 12, 12], [-36, -4, 10], [-18, -14, 10], [0, -18, 10], [18, -12, 10], [32, -2, 10], [-4, -30, 9]];
  const quay = pen.poly([[-64, 20], [64, 20], [64, 26], [-64, 26]]);
  const boat = pen.smooth([[-20, 38], [-12, 44], [14, 44], [22, 36], [14, 40], [-12, 40]]);
  return [
    pen.engrave(hill, { angle: 20, spacing: 3, width: 0.35, outline: 1 }),
    pen.engrave(spots.map(([x, y, w]) => house(x, y, w)).join(""), { angle: 90, spacing: 2.2, width: 0.4, outline: 0.9 }),
    pen.engrave(spots.map(([x, y, w]) => roof(x, y, w)).join(""), { angle: 45, spacing: 1.1, color: pen.palette.accent, width: 0.5, outline: 0.9 }),
    pen.engrave(quay, { angle: 0, spacing: 1.4, color: pen.palette.ink, width: 0.4, outline: 1 }),
    waves(pen, [32, 50, 57]),
    pen.line(`M${pen.xy(2, 40)}L${pen.xy(2, 8)}`, { width: 1.2 }),
    pen.engrave(pen.poly([[3, 10], [18, 34], [3, 36]]), { angle: 0, spacing: 1.6, width: 0.4, outline: 0.9 }),
    pen.engrave(boat, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1 }),
  ].join("");
};

/** Guatemala: Lake Atitlán under its volcanoes. */
const guatemala: NationalSymbol = (pen) => {
  // A volcano's cone: slopes that steepen as they climb, to a crater's flat lip.
  const cone = (x: number, top: number, spread: number) => pen.poly([
    [x - spread, 20], [x - spread * 0.55, 20 - (20 - top) * 0.35], [x - spread * 0.25, 20 - (20 - top) * 0.72], [x - 5, top], [x + 5, top],
    [x + spread * 0.25, 20 - (20 - top) * 0.72], [x + spread * 0.55, 20 - (20 - top) * 0.35], [x + spread, 20],
  ]);
  const volcanoes = cone(-36, -30, 40) + cone(14, -40, 44) + cone(50, -18, 26);
  const lake = pen.poly([[-64, 20], [64, 20], [60, 42], [-60, 42]]);
  const shore = pen.smooth([[-64, 42], [-30, 38], [0, 44], [34, 38], [64, 42], [62, 52], [-62, 52]]);
  const boat = pen.smooth([[-14, 30], [-8, 34], [12, 34], [18, 28], [12, 31], [-8, 31]]);
  const reflect = [-34, 18, 48].map((x) => `M${pen.xy(x, 24)}L${pen.xy(x + 1, 36)}`).join("");
  return [
    pen.engrave(volcanoes, { angle: 60, spacing: 2.2, width: 0.4, outline: 1.2 }),
    pen.engrave(lake, { angle: 0, spacing: 2.2, width: 0.35, outline: 0 }),
    pen.line(reflect, { color: pen.palette.ink, width: 1.2, opacity: 0.6 }),
    pen.engrave(boat, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.engrave(shore, { angle: 20, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1 }),
  ].join("");
};

/** Guyana: Kaieteur Falls, pouring off the plateau into the forest gorge. */
const guyana: NationalSymbol = (pen) => {
  // The river leaves the forested plateau in one broad fall, into the gorge and its spray.
  const edge = (y: number, side: number) => side * span(y, 64);
  const plateau = (side: number) => pen.poly([
    [side * 16, -28], [edge(-28, side), -28], [edge(-10, side), -10], [edge(10, side), 10], [edge(30, side), 30], [side * 20, 30], [side * 17, 10], [side * 19, -8],
  ]);
  const river = pen.poly([[-16, -28], [16, -28], [26, -44], [-26, -44]]);
  const woods = forest(pen, -30, -span(-30, 64), -18, 10) + forest(pen, -30, 18, span(-30, 64), 10, 1);
  const gorge = pen.smooth(Array.from({ length: 13 }, (_, i): [number, number] => {
    const x = -span(40, 64) + (i * 2 * span(40, 64)) / 12;
    return [x, 30 + (i % 2 === 0 ? 0 : -4)];
  }).concat([[span(52, 64), 52], [-span(52, 64), 52]]));
  const mist = ellipse(pen, 0, 30, 20, 6);
  return [
    pen.engrave(river, { angle: 0, spacing: 3, width: 0.35, outline: 1 }),
    pen.engrave(plateau(-1) + plateau(1), { angle: 80, spacing: 1.3, color: pen.palette.ink, width: 0.45, outline: 1.1 }),
    pen.engrave(woods, { angle: 45, spacing: 1.4, width: 0.4, outline: 1 }),
    pen.line(curtain(pen, -15, 15, -27, 30, 2.4), { color: pen.palette.accent, width: 1 }),
    pen.engrave(gorge, { angle: 45, spacing: 1.6, width: 0.4, outline: 1 }),
    pen.engrave(mist, { angle: 0, spacing: 4, width: 0.3, outline: 0.9 }),
  ].join("");
};

/** Haiti: the Citadelle Laferrière, the fortress on the mountain's crest. */
const haiti: NationalSymbol = (pen) => {
  const mountain = pen.smooth([[-64, 50], [-40, 20], [-20, 6], [20, 4], [40, 18], [64, 50]]);
  const fort = pen.poly([[-40, 12], [-40, -18], [20, -18], [34, -8], [44, 8], [34, 12]]);
  const prow = pen.poly([[20, -18], [34, -8], [44, 8], [34, 12], [26, -4]]);
  const windows = Array.from({ length: 6 }, (_, i) => pen.poly([[-34 + i * 9, -8], [-31 + i * 9, -8], [-31 + i * 9, -4], [-34 + i * 9, -4]])).join("");
  const top = pen.poly([[-36, -18], [16, -18], [16, -26], [-36, -26]]);
  const trees = forest(pen, 34, -58, 58, 16);
  return [
    pen.engrave(mountain, { angle: 20, spacing: 2.8, width: 0.4, outline: 1.1 }),
    pen.engrave(fort, { angle: 90, spacing: 2, width: 0.4, outline: 1.3 }),
    pen.engrave(prow, { angle: 30, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1.1 }),
    pen.engrave(top, { angle: 0, spacing: 1.6, width: 0.4, outline: 1 }),
    pen.solid(windows),
    pen.engrave(trees, { angle: 45, spacing: 1.4, color: pen.palette.ink, width: 0.4, outline: 0.9 }),
  ].join("");
};

/** Honduras: the scarlet macaw, its long tail hanging from the branch. */
const honduras: NationalSymbol = (pen) => {
  const body = pen.smooth([[-8, -24], [8, -22], [14, -4], [12, 14], [4, 22], [-6, 18], [-10, 0]]);
  const head = pen.smooth([[-8, -24], [-10, -36], [-20, -42], [-30, -38], [-30, -28], [-20, -20]]);
  const beak = pen.smooth([[-28, -38], [-40, -38], [-42, -26], [-36, -22], [-34, -28], [-28, -26]]);
  const face = pen.smooth([[-26, -36], [-20, -38], [-16, -32], [-22, -28]]);
  const wing = pen.smooth([[2, -16], [14, -10], [18, 10], [12, 26], [4, 12]]);
  const tail = limb(pen, [[6, 20, 10], [12, 40, 7], [18, 62, 2]]);
  const branch = limb(pen, [[-58, 16, 4], [0, 18, 4.4], [58, 12, 3.6]]);
  return [
    pen.engrave(branch, { angle: 0, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.engrave(tail, { angle: 80, spacing: 1.3, color: pen.palette.accent, width: 0.55, outline: 1.1 }),
    pen.engrave(body, { angle: 60, spacing: 1.3, color: pen.palette.accent, width: 0.55, outline: 1.2 }),
    pen.engrave(wing, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.line(`M${pen.xy(6, -6)}Q${pen.xy(14, 4)} ${pen.xy(10, 18)}`, { color: pen.palette.bg, width: 1 }),
    pen.engrave(head, { angle: 60, spacing: 1.3, color: pen.palette.accent, width: 0.55, outline: 1.2 }),
    pen.solid(face, pen.palette.bg),
    pen.line(face, { width: 0.8 }),
    pen.engrave(beak, { angle: 0, spacing: 1.2, width: 0.45, outline: 1.1 }),
    pen.solid(pen.circle(-21, -33, 1.4)),
  ].join("");
};

/** Jamaica: the doctor bird, the streamertail hummingbird, at a flower. */
const jamaica: NationalSymbol = (pen) => {
  const body = pen.smooth([[-4, -10], [10, -12], [20, -4], [22, 6], [12, 10], [-2, 6]]);
  const head = pen.circle(-8, -8, 7);
  const bill = limb(pen, [[-14, -8, 2.4], [-36, -4, 1.4], [-44, -2, 0.6]]);
  const wing = feathers(pen, [8, -8], -150, -100, 38, 5, 5);
  const streamers = `M${pen.xy(20, 4)}C${pen.xy(34, 14)} ${pen.xy(40, 34)} ${pen.xy(58, 44)}M${pen.xy(20, 6)}C${pen.xy(32, 18)} ${pen.xy(34, 38)} ${pen.xy(50, 52)}`;
  const flower = [[-54, 10], [-60, 18], [-52, 24], [-44, 18]].map(([x, y]) => pen.circle(x, y, 5)).join("");
  const stem = pen.smooth([[-50, 24], [-48, 40], [-40, 58]], false);
  return [
    pen.line(stem, { width: 1.4 }),
    pen.engrave(blade(pen, [-47, 40], [-26, 34], 8), { angle: 30, spacing: 1.4, width: 0.4, outline: 0.9 }),
    pen.engrave(flower, { angle: 45, spacing: 1.2, color: pen.palette.accent, width: 0.5, outline: 0.9 }),
    pen.line(streamers, { width: 1.8 }),
    pen.engrave(wing, { angle: 60, spacing: 1.6, width: 0.4, outline: 0.9 }),
    pen.engrave(body, { angle: 60, spacing: 1.3, color: pen.palette.ink, width: 0.5, outline: 1.2 }),
    pen.engrave(head, { angle: 60, spacing: 1.3, color: pen.palette.ink, width: 0.5, outline: 1.1 }),
    pen.engrave(bill, { angle: 0, spacing: 1, color: pen.palette.accent, width: 0.5, outline: 0.9 }),
    pen.solid(pen.circle(-9, -10, 1.3), pen.palette.bg),
  ].join("");
};

/** Nicaragua: the mask of El Güegüense, its painted cheeks and its moustache. */
const nicaragua: NationalSymbol = (pen) => {
  const hat = pen.smooth([[-40, -34], [-20, -40], [0, -42], [20, -40], [40, -34], [24, -30], [0, -30], [-24, -30]]) + pen.poly([[-18, -32], [18, -32], [14, -54], [-14, -54]]);
  const plume = blade(pen, [10, -52], [36, -64], 8) + blade(pen, [8, -52], [28, -70], 7);
  const face = pen.smooth([[-24, -30], [24, -30], [28, -8], [22, 18], [10, 34], [0, 38], [-10, 34], [-22, 18], [-28, -8]]);
  const cheeks = pen.circle(-14, 6, 6) + pen.circle(14, 6, 6);
  const eyes = pen.smooth([[-18, -12], [-12, -16], [-6, -12], [-12, -9]]) + pen.smooth([[6, -12], [12, -16], [18, -12], [12, -9]]);
  const brows = `M${pen.xy(-20, -18)}Q${pen.xy(-12, -24)} ${pen.xy(-4, -19)}M${pen.xy(4, -19)}Q${pen.xy(12, -24)} ${pen.xy(20, -18)}`;
  const nose = `M${pen.xy(0, -12)}L${pen.xy(-3, 6)}Q${pen.xy(0, 9)} ${pen.xy(3, 6)}`;
  const moustache = pen.smooth([[0, 12], [-10, 10], [-22, 16], [-14, 18], [-4, 16], [0, 18], [4, 16], [14, 18], [22, 16], [10, 10]]);
  return [
    pen.engrave(plume, { angle: 30, spacing: 1.4, color: pen.palette.accent, width: 0.5, outline: 0.9 }),
    pen.engrave(face, { angle: 90, spacing: 3.4, width: 0.3, outline: 1.3 }),
    pen.engrave(cheeks, { angle: 45, spacing: 1.2, color: pen.palette.accent, width: 0.5, outline: 0 }),
    pen.engrave(hat, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1.1 }),
    pen.solid(eyes),
    pen.line(brows + nose, { width: 1.3 }),
    pen.engrave(moustache, { angle: 0, spacing: 1, color: pen.palette.ink, width: 0.45, outline: 1 }),
  ].join("");
};

/** Panama: a ship rising through the locks of the canal. */
const panama: NationalSymbol = (pen) => {
  // Three chambers stepping down, each at its own water, the gates between them, and a
  // ship riding in the middle one.
  const hills = pen.smooth([[-64, -10], [-40, -30], [-10, -18], [20, -36], [48, -20], [64, -26], [64, 0], [-64, 0]]);
  const concrete = pen.poly([[-64, 10], [-22, 10], [-22, 24], [22, 24], [22, 38], [64, 38], [60, 52], [-60, 52]]);
  const waters = pen.poly([[-64, 0], [-22, 0], [-22, 10], [-64, 10]]) + pen.poly([[-22, 14], [22, 14], [22, 24], [-22, 24]]) + pen.poly([[22, 28], [64, 28], [64, 38], [22, 38]]);
  const gates = [-22, 22].map((x) => pen.poly([[x - 2, x < 0 ? -6 : 8], [x + 2, x < 0 ? -6 : 8], [x + 2, x < 0 ? 24 : 38], [x - 2, x < 0 ? 24 : 38]])).join("");
  const hull = pen.poly([[-16, 14], [14, 14], [20, 4], [-18, 4]]);
  const boxes = Array.from({ length: 5 }, (_, i) => pen.poly([[-14 + i * 5, 4], [-10 + i * 5, 4], [-10 + i * 5, -2 - (i % 2) * 3], [-14 + i * 5, -2 - (i % 2) * 3]])).join("");
  const bridge = pen.poly([[10, 4], [16, 4], [16, -12], [10, -12]]);
  return [
    pen.engrave(hills, { angle: 30, spacing: 2.6, width: 0.4, outline: 1 }),
    pen.engrave(concrete, { angle: 0, spacing: 1.3, color: pen.palette.ink, width: 0.45, outline: 1.1 }),
    pen.engrave(waters, { angle: 0, spacing: 2.4, width: 0.4, outline: 0.9 }),
    pen.engrave(hull, { angle: 0, spacing: 1.2, color: pen.palette.accent, width: 0.55, outline: 1.1 }),
    pen.engrave(boxes, { angle: 90, spacing: 1.4, width: 0.4, outline: 0.9 }),
    pen.engrave(bridge, { angle: 90, spacing: 1.4, width: 0.4, outline: 1 }),
    pen.engrave(gates, { angle: 45, spacing: 1, color: pen.palette.ink, width: 0.4, outline: 1 }),
  ].join("");
};

/** Paraguay: ñandutí, the spider's-web lace, worked in a wheel. */
const paraguay: NationalSymbol = (pen) => {
  const spokes = Array.from({ length: 24 }, (_, i) => {
    const a = (2 * Math.PI * i) / 24;
    return `M${pen.xy(0, 0)}L${pen.xy(58 * Math.cos(a), 58 * Math.sin(a))}`;
  }).join("");
  const ring = (r: number, wave: number) => pen.smooth(Array.from({ length: 48 }, (_, i): [number, number] => {
    const a = (2 * Math.PI * i) / 48;
    const rr = r + (i % 2 === 0 ? wave : -wave);
    return [rr * Math.cos(a), rr * Math.sin(a)];
  }));
  const petals = (r: number, size: number, count: number, turn: number) => Array.from({ length: count }, (_, i) => {
    const a = (2 * Math.PI * i) / count + turn;
    return blade(pen, [(r - size) * Math.cos(a), (r - size) * Math.sin(a)], [(r + size) * Math.cos(a), (r + size) * Math.sin(a)], size * 0.8);
  }).join("");
  return [
    pen.line(spokes, { width: 0.6, opacity: 0.8 }),
    pen.line(ring(12, 1) + ring(34, 1.4) + ring(58, 2), { width: 1 }),
    pen.engrave(petals(24, 7, 12, 0), { angle: 45, spacing: 1.2, color: pen.palette.accent, width: 0.5, outline: 0.9 }),
    pen.engrave(petals(46, 8, 16, Math.PI / 16), { angle: -45, spacing: 1.4, width: 0.45, outline: 0.9 }),
    pen.engrave(pen.circle(0, 0, 6), { angle: 0, spacing: 1, color: pen.palette.ink, width: 0.4, outline: 1 }),
  ].join("");
};

/** Peru: Machu Picchu on its saddle, under the peak of Huayna Picchu. */
const peru: NationalSymbol = (pen) => {
  const peak = pen.smooth([[-4, 20], [4, -20], [12, -48], [22, -56], [30, -40], [38, -10], [52, 20]], false) + "Z";
  const ridge = pen.smooth([[-64, 34], [-50, 12], [-30, 4], [0, 8], [30, 14], [52, 20], [64, 30], [64, 52], [-64, 52]]);
  const terraces = [14, 20, 26, 32, 38].map((y, i) => `M${pen.xy(-56 + i * 3, y)}L${pen.xy(-8 - i * 2, y + 1)}`).join("");
  const house = (x: number, y: number, w: number) => pen.poly([[x - w / 2, y], [x + w / 2, y], [x + w / 2, y - 6], [x, y - 11], [x - w / 2, y - 6]]);
  const town = [[-44, 10, 8], [-34, 8, 8], [-24, 8, 9], [-14, 10, 8], [-4, 12, 8], [8, 14, 9], [-30, 20, 8], [-18, 22, 8]].map(([x, y, w]) => house(x, y, w)).join("");
  return [
    pen.engrave(peak, { angle: 70, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1.2 }),
    pen.engrave(ridge, { angle: 20, spacing: 2.6, width: 0.4, outline: 1.1 }),
    pen.line(terraces, { width: 1 }),
    pen.engrave(town, { angle: 90, spacing: 1.2, width: 0.4, outline: 0.9 }),
  ].join("");
};

/** Saint Kitts and Nevis: the fortress of Brimstone Hill above the sea. */
const saintKitts: NationalSymbol = (pen) => {
  const hill = pen.smooth([[-64, 40], [-40, 10], [-16, -14], [8, -20], [30, -6], [52, 20], [64, 40]]);
  const bastions = pen.poly([[-30, -14], [-18, -26], [20, -26], [30, -14], [20, -4], [-20, -4]]);
  const citadel = pen.poly([[-12, -26], [14, -26], [14, -40], [-12, -40]]);
  const crenels = Array.from({ length: 5 }, (_, i) => pen.poly([[-12 + i * 6, -40], [-9 + i * 6, -40], [-9 + i * 6, -44], [-12 + i * 6, -44]])).join("");
  const nevis = pen.smooth([[20, 40], [36, 30], [52, 22], [64, 30]], false);
  return [
    pen.line(nevis, { color: pen.palette.accent, width: 1.2 }),
    pen.engrave(hill, { angle: 20, spacing: 2.2, width: 0.4, outline: 1.1 }),
    pen.engrave(bastions, { angle: 0, spacing: 1.6, color: pen.palette.ink, width: 0.45, outline: 1.2 }),
    pen.engrave(citadel, { angle: 90, spacing: 2, width: 0.4, outline: 1.1 }),
    pen.engrave(crenels, { angle: 0, spacing: 1, width: 0.4, outline: 0.8 }),
    pen.solid(pen.poly([[-2, -32], [4, -32], [4, -26], [-2, -26]])),
    waves(pen, [46, 54]),
  ].join("");
};

/** Saint Lucia: the twin Pitons rising from the sea. */
const saintLucia: NationalSymbol = (pen) => {
  const gros = pen.smooth([[-58, 30], [-44, 0], [-34, -30], [-26, -48], [-18, -34], [-10, 0], [0, 30]], false) + "Z";
  const petit = pen.smooth([[-4, 30], [8, 4], [16, -22], [22, -34], [28, -20], [36, 6], [48, 30]], false) + "Z";
  const shore = pen.smooth([[-64, 30], [-30, 26], [0, 30], [30, 26], [64, 30], [64, 36], [-64, 36]]);
  const sail = pen.poly([[40, 44], [52, 44], [46, 18]]);
  return [
    pen.engrave(gros, { angle: 60, spacing: 1.6, color: pen.palette.ink, width: 0.45, outline: 1.2 }),
    pen.engrave(petit, { angle: 60, spacing: 2.4, width: 0.4, outline: 1.2 }),
    pen.engrave(shore, { angle: 0, spacing: 1.4, color: pen.palette.ink, width: 0.4, outline: 1 }),
    waves(pen, [42, 50, 58]),
    pen.engrave(sail, { angle: 0, spacing: 1.4, width: 0.4, outline: 0.9 }),
  ].join("");
};

/** Saint Vincent and the Grenadines: the Saint Vincent parrot. */
const saintVincent: NationalSymbol = (pen) => {
  const body = pen.smooth([[-10, -20], [8, -18], [16, 0], [14, 20], [4, 30], [-8, 24], [-14, 4]]);
  const head = pen.smooth([[-10, -20], [-12, -34], [-22, -40], [-32, -36], [-32, -26], [-22, -18]]);
  const beak = pen.smooth([[-30, -36], [-40, -34], [-42, -24], [-36, -20], [-34, -26], [-30, -24]]);
  const wing = feathers(pen, [4, -10], 60, 110, 38, 6, 7);
  const tail = feathers(pen, [4, 26], 70, 110, 30, 5, 7);
  const branch = limb(pen, [[-58, 24, 4], [0, 26, 4.4], [58, 20, 3.6]]);
  return [
    pen.engrave(branch, { angle: 0, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.engrave(tail, { angle: 90, spacing: 1.4, color: pen.palette.accent, width: 0.5, outline: 0.9 }),
    pen.engrave(body, { angle: 60, spacing: 1.8, width: 0.45, outline: 1.2 }),
    pen.engrave(wing, { angle: 20, spacing: 1.3, color: pen.palette.ink, width: 0.45, outline: 0.9 }),
    pen.engrave(head, { angle: 60, spacing: 2.6, width: 0.35, outline: 1.2 }),
    pen.engrave(beak, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.solid(pen.circle(-22, -31, 2.6), pen.palette.accent),
    pen.solid(pen.circle(-22, -31, 1.1)),
  ].join("");
};

/** Suriname: the blue poison dart frog, found nowhere else. */
const suriname: NationalSymbol = (pen) => {
  const body = pen.smooth([[-24, 0], [-18, -14], [0, -20], [18, -14], [26, 0], [20, 14], [0, 18], [-20, 14]]);
  const head = pen.smooth([[-24, -4], [-34, -10], [-42, -4], [-40, 6], [-28, 8]]);
  const eye = pen.circle(-32, -8, 4);
  const legs = limb(pen, [[16, 10, 8], [30, 20, 5], [22, 30, 4], [34, 34, 3]]) + limb(pen, [[-18, 10, 6], [-24, 24, 4], [-32, 30, 3]]);
  const toes = [[34, 34], [-32, 30]].map(([x, y]) => `M${pen.xy(x, y)}L${pen.xy(x + 4, y - 2)}M${pen.xy(x, y)}L${pen.xy(x + 4, y + 2)}M${pen.xy(x, y)}L${pen.xy(x + 1, y + 4)}`).join("");
  const spots = [[-8, -8], [4, -12], [12, -4], [-2, 4], [10, 8], [-14, 6], [18, -8]].map(([x, y]) => pen.circle(x, y, 2)).join("");
  const leaf = pen.smooth([[-60, 40], [-30, 30], [10, 34], [50, 28], [62, 36], [30, 46], [-20, 48]]);
  return [
    pen.engrave(leaf, { angle: 20, spacing: 1.8, width: 0.4, outline: 1.1 }),
    pen.line(`M${pen.xy(-58, 40)}Q${pen.xy(0, 38)} ${pen.xy(60, 36)}`, { width: 0.8 }),
    pen.engrave(legs, { angle: 60, spacing: 1.2, color: pen.palette.accent, width: 0.55, outline: 1 }),
    pen.line(toes, { width: 1.4 }),
    pen.engrave(body, { angle: 60, spacing: 1.2, color: pen.palette.accent, width: 0.6, outline: 1.3 }),
    pen.engrave(head, { angle: 60, spacing: 1.2, color: pen.palette.accent, width: 0.6, outline: 1.2 }),
    pen.solid(spots, pen.palette.ink),
    pen.solid(eye),
    pen.solid(pen.circle(-33, -9, 1.2), pen.palette.bg),
  ].join("");
};

/** Trinidad and Tobago: the steelpan, its notes hammered into the drum's face. */
const trinidad: NationalSymbol = (pen) => {
  const face = ellipse(pen, 0, -10, 50, 26, 32);
  const skirt = pen.smooth([[-50, -10], [-48, 30], [-30, 40], [0, 42], [30, 40], [48, 30], [50, -10], [30, 10], [0, 16], [-30, 10]]);
  const notes = [[0, -24, 10, 5], [-24, -18, 9, 5], [24, -18, 9, 5], [-34, -4, 8, 4.4], [34, -4, 8, 4.4], [-14, -4, 8, 4.4], [14, -4, 8, 4.4], [0, 4, 7, 4]]
    .map(([x, y, rx, ry]) => ellipse(pen, x, y, rx, ry, 16)).join("");
  const sticks = limb(pen, [[20, 30, 2.2], [52, 58, 1.8]]) + limb(pen, [[-20, 30, 2.2], [-52, 58, 1.8]]);
  const tips = pen.circle(20, 30, 4) + pen.circle(-20, 30, 4);
  return [
    pen.engrave(skirt, { angle: 90, spacing: 2.2, width: 0.4, outline: 1.2 }),
    pen.engrave(face, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.5, outline: 1.3 }),
    pen.engrave(notes, { angle: 45, spacing: 1.6, width: 0.45, outline: 1 }),
    pen.engrave(sticks, { angle: 0, spacing: 1, color: pen.palette.ink, width: 0.4, outline: 0.9 }),
    pen.engrave(tips, { angle: 0, spacing: 1.2, color: pen.palette.accent, width: 0.5, outline: 0.9 }),
  ].join("");
};

/** Uruguay: the mate gourd and its silver bombilla. */
const uruguay: NationalSymbol = (pen) => {
  const gourd = pen.smooth([[-18, -18], [-30, -4], [-34, 18], [-26, 40], [0, 50], [26, 40], [34, 18], [30, -4], [18, -18]]);
  const rim = pen.smooth([[-20, -18], [0, -24], [20, -18], [0, -12]]);
  const leaves = pen.smooth([[-16, -20], [-10, -26], [0, -22], [8, -28], [16, -22], [0, -16]]);
  const straw = limb(pen, [[4, -20, 3], [18, -54, 2.6], [24, -60, 2.6], [32, -60, 2.2]]);
  const band = `M${pen.xy(-32, 8)}Q${pen.xy(0, 18)} ${pen.xy(32, 8)}M${pen.xy(-33, 14)}Q${pen.xy(0, 24)} ${pen.xy(33, 14)}`;
  const flask = pen.poly([[38, 50], [58, 50], [58, 0], [52, -8], [44, -8], [38, 0]]);
  return [
    ground(pen, -46, 62, 52),
    pen.engrave(flask, { angle: 90, spacing: 2.4, width: 0.35, outline: 1.1 }),
    pen.engrave(gourd, { angle: 60, spacing: 1.4, color: pen.palette.ink, width: 0.5, outline: 1.3 }),
    pen.line(band, { color: pen.palette.accent, width: 1.4 }),
    pen.engrave(rim, { angle: 0, spacing: 1.2, width: 0.45, outline: 1.1 }),
    pen.engrave(leaves, { angle: 30, spacing: 1.2, color: pen.palette.accent, width: 0.5, outline: 0.8 }),
    pen.engrave(straw, { angle: 0, spacing: 2, width: 0.4, outline: 1 }),
  ].join("");
};

/** Venezuela: Angel Falls, a thread of water off the tepui's sheer wall. */
const venezuela: NationalSymbol = (pen) => {
  // The tepui's sheer wall, and the one long thread of water off its rim into the forest.
  const tepui = pen.poly([
    [-54, 40], [-50, 20], [-54, 14], [-48, 0], [-50, -16], [-44, -24], [-46, -36], [-36, -42], [-20, -44], [0, -47], [18, -45], [30, -42],
    [34, -32], [30, -20], [36, -10], [34, 6], [40, 14], [38, 40],
  ]);
  const seams = [-44, -30, -16, 22, 34].map((x, i) => `M${pen.xy(x, -42 + (i % 2) * 3)}L${pen.xy(x + 1, 36)}`).join("");
  const channel = pen.poly([[-4, -47], [8, -48], [9, 36], [-3, 36]]);
  const fall = `M${pen.xy(0, -47)}C${pen.xy(1, -30)} ${pen.xy(3, 0)} ${pen.xy(4, 30)}M${pen.xy(4, -48)}C${pen.xy(5, -30)} ${pen.xy(6, 0)} ${pen.xy(7, 30)}`;
  const mist = ellipse(pen, 4, 32, 14, 5);
  const woods = forest(pen, 36, -62, 62, 16);
  return [
    pen.engrave(tepui, { angle: 80, spacing: 1.3, color: pen.palette.ink, width: 0.45, outline: 1.2 }),
    pen.line(seams, { color: pen.palette.bg, width: 0.8 }),
    pen.solid(channel, pen.palette.bg),
    pen.line(fall, { color: pen.palette.accent, width: 1.3 }),
    pen.engrave(mist, { angle: 0, spacing: 4, width: 0.3, outline: 0.9 }),
    pen.engrave(woods, { angle: 45, spacing: 1.6, width: 0.4, outline: 1 }),
  ].join("");
};

export const AMERICAS_REST_SYMBOLS: Readonly<Record<string, NationalSymbol>> = {
  ag: antigua,
  bs: bahamas,
  bb: barbados,
  bz: belize,
  bo: bolivia,
  cl: chile,
  co: colombia,
  cr: costaRica,
  cu: cuba,
  dm: dominica,
  do: dominicanRepublic,
  ec: ecuador,
  sv: elSalvador,
  gd: grenada,
  gt: guatemala,
  gy: guyana,
  ht: haiti,
  hn: honduras,
  jm: jamaica,
  ni: nicaragua,
  pa: panama,
  py: paraguay,
  pe: peru,
  kn: saintKitts,
  lc: saintLucia,
  vc: saintVincent,
  sr: suriname,
  tt: trinidad,
  uy: uruguay,
  ve: venezuela,
};
