import { ground, quadPoints, type NationalSymbol, type Pen } from "@/lib/certificate/themes/designs/national/kit";
import { limbPoints } from "@/lib/certificate/themes/engrave";

// The symbols of Asia, Oceania and Africa in batch 2 of M7.21, the owner's list.
// Temples were set aside as places of worship,
// Indonesia's Borobudur among them, and India's lion capital as its state emblem.

type Pt = readonly [number, number];

const limb = (pen: Pen, points: (readonly [number, number, number])[]) => pen.poly(limbPoints(points).map(([x, y]) => [x, y]));

function blade(pen: Pen, base: Pt, tip: Pt, width: number, point = 0.5): string {
  const [dx, dy] = [tip[0] - base[0], tip[1] - base[1]];
  const length = Math.hypot(dx, dy) || 1;
  const [nx, ny] = [-dy / length, dx / length];
  const mid: Pt = [base[0] + dx * point, base[1] + dy * point];
  return pen.smooth([base, [mid[0] + (nx * width) / 2, mid[1] + (ny * width) / 2], tip, [mid[0] - (nx * width) / 2, mid[1] - (ny * width) / 2]]);
}

/** China: the Great Wall, over the hills from tower to tower. */
const china: NationalSymbol = (pen) => {
  const path: [number, number][] = [[-64, 30], [-44, 10], [-26, 18], [-6, -6], [14, 2], [34, -22], [56, -10]];
  const top = path;
  const bottom = path.map(([x, y]): [number, number] => [x, y + 10]).reverse();
  const wall = pen.smooth([...top, ...bottom]);
  // Merlons along the top of the wall, stepped out by their share of its length.
  const crenels = Array.from({ length: 26 }, (_, i) => {
    const idx = (i / 25) * (path.length - 1);
    const k = Math.min(path.length - 2, Math.floor(idx));
    const f = idx - k;
    const [x, y] = [path[k][0] + (path[k + 1][0] - path[k][0]) * f, path[k][1] + (path[k + 1][1] - path[k][1]) * f];
    return pen.poly([[x - 1.8, y], [x + 1.8, y], [x + 1.8, y - 3.5], [x - 1.8, y - 3.5]]);
  }).join("");
  const tower = ([x, y]: Pt) => [
    pen.engrave(pen.poly([[x - 7, y + 12], [x + 7, y + 12], [x + 7, y - 10], [x - 7, y - 10]]), { angle: 0, spacing: 1.8, width: 0.45, outline: 1.1 }),
    pen.solid(pen.poly([[x - 2.2, y + 2], [x + 2.2, y + 2], [x + 2.2, y - 4], [x - 2.2, y - 4]])),
    pen.engrave(pen.poly([[x - 8.5, y - 10], [x + 8.5, y - 10], [x + 6, y - 15], [x - 6, y - 15]]), { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.4, outline: 0.9 }),
  ].join("");
  const hills = pen.smooth([[-66, 44], [-44, 24], [-26, 32], [-6, 10], [14, 18], [34, -6], [60, 6], [66, 58], [-66, 58]]);
  return [
    pen.engrave(hills, { angle: 25, spacing: 2.6, width: 0.4, outline: 1 }),
    pen.engrave(wall, { angle: 0, spacing: 1.8, width: 0.45, color: pen.palette.ink, outline: 1.1 }),
    pen.solid(crenels),
    tower([-44, 10]), tower([-6, -6]), tower([34, -22]),
  ].join("");
};

/** Japan: Mount Fuji, snow on its crown. */
const japan: NationalSymbol = (pen) => {
  const mountain = pen.smooth([[-66, 50], [-40, 30], [-20, 6], [-10, -18], [-6, -30], [6, -30], [10, -18], [20, 6], [40, 30], [66, 50]], false) + `L${pen.xy(66, 50)}Z`;
  const snow = pen.poly([[-10, -18], [-6, -30], [6, -30], [10, -18], [16, -4], [10, -8], [6, 0], [0, -10], [-6, 0], [-10, -8], [-16, -4]]);
  const sun = pen.circle(34, -44, 11);
  const clouds = [pen.smooth([[-58, 12], [-50, 6], [-40, 8], [-34, 4], [-24, 8], [-18, 12]], false), pen.smooth([[18, 20], [28, 14], [38, 16], [46, 12], [56, 16]], false)].join("");
  return [
    pen.engrave(sun, { angle: 0, spacing: 2, width: 0.5, outline: 1.1 }),
    pen.engrave(mountain, { angle: 70, spacing: 2.2, width: 0.45, outline: 1.2 }),
    pen.solid(snow, pen.palette.bg),
    pen.line(snow, { width: 1 }),
    pen.line(clouds, { color: pen.palette.accent, width: 1.3 }),
    ground(pen, -64, 64, 52),
  ].join("");
};

/** South Korea: the mugunghwa, the rose of Sharon, its dark heart and its stamen. */
const southKorea: NationalSymbol = (pen) => {
  const centre: Pt = [0, -12];
  const petals = Array.from({ length: 5 }, (_, i) => {
    const a = ((i * 72 - 90) * Math.PI) / 180;
    const tip: Pt = [centre[0] + 44 * Math.cos(a), centre[1] + 44 * Math.sin(a)];
    return pen.smooth([centre, [centre[0] + 34 * Math.cos(a - 0.5), centre[1] + 34 * Math.sin(a - 0.5)], tip, [centre[0] + 34 * Math.cos(a + 0.5), centre[1] + 34 * Math.sin(a + 0.5)]]);
  });
  const heart = Array.from({ length: 20 }, (_, i) => {
    const a = (i * 18 * Math.PI) / 180;
    return `M${pen.xy(...centre)}L${pen.xy(centre[0] + 14 * Math.cos(a), centre[1] + 14 * Math.sin(a))}`;
  }).join("");
  const stamen = limb(pen, [[0, -12, 2.4], [4, -26, 2], [8, -36, 1.6]]);
  const pollen = [[8, -38], [5, -36], [11, -35], [9, -41]].map(([x, y]) => pen.circle(x, y, 1.6)).join("");
  const leaf = (x: number, y: number, side: number) => blade(pen, [x, y], [x + side * 26, y + 16], 13);
  return [
    pen.engrave(leaf(-6, 28, -1) + leaf(6, 34, 1), { angle: 30, spacing: 1.8, width: 0.45, outline: 1 }),
    pen.line(pen.smooth([[0, 26], [0, 44], [2, 60]], false), { width: 2 }),
    ...petals.map((d, i) => pen.engrave(d, { angle: i * 72, spacing: 2.4, width: 0.45, outline: 1.2 })),
    pen.line(heart, { color: pen.palette.ink, width: 1.2 }),
    pen.engrave(stamen, { angle: 0, spacing: 1, width: 0.4, color: pen.palette.ink, outline: 0.9 }),
    pen.solid(pollen, pen.palette.accent),
  ].join("");
};

/** The Philippines: the rice terraces of Banaue, stepped down the mountain. */
const philippines: NationalSymbol = (pen) => {
  const rows = Array.from({ length: 8 }, (_, i) => {
    const y = -46 + i * 12.5;
    const half = 22 + i * 6;
    const band: [number, number][] = [];
    for (let j = 0; j <= 10; j += 1) {
      const x = -half + (2 * half * j) / 10;
      band.push([x, y + 3 * Math.sin((j + i) * 0.9) + Math.abs(x) * 0.12]);
    }
    const lower = band.map(([x, by]): [number, number] => [x, by + 8]).reverse();
    return pen.smooth([...band, ...lower]);
  });
  const hut = [pen.poly([[-40, -48], [-28, -48], [-28, -40], [-40, -40]]), pen.poly([[-43, -48], [-34, -58], [-25, -48]])];
  return [
    ...rows.map((d, i) => pen.engrave(d, { angle: i % 2 === 0 ? 0 : 10, spacing: 2.2, width: 0.45, outline: 1.1 })),
    pen.engrave(hut[0], { angle: 90, spacing: 1.2, width: 0.4, color: pen.palette.ink, outline: 0.9 }),
    pen.engrave(hut[1], { angle: 60, spacing: 1.2, width: 0.4, outline: 0.9 }),
  ].join("");
};

/** India: the peacock, his train spread. */
const india: NationalSymbol = (pen) => {
  const fanCentre: Pt = [0, 20];
  const feathers = Array.from({ length: 15 }, (_, i) => {
    const a = ((-160 + i * (140 / 14)) * Math.PI) / 180;
    const [x, y] = [fanCentre[0] + 62 * Math.cos(a), fanCentre[1] + 62 * Math.sin(a)];
    return { x, y, a };
  });
  const quills = feathers.map(({ x, y }) => `M${pen.xy(...fanCentre)}L${pen.xy(x, y)}`).join("");
  const eyes = feathers.map(({ x, y }) => pen.smooth([[x, y - 6], [x + 5, y], [x, y + 6], [x - 5, y]])).join("");
  const pupils = feathers.map(({ x, y }) => pen.circle(x, y, 2)).join("");
  const fan = pen.smooth([[-58, 20], ...feathers.map(({ x, y }): [number, number] => [x * 1.06, fanCentre[1] + (y - fanCentre[1]) * 1.06]), [58, 20]]);
  const body = pen.smooth([[-8, 52], [-12, 30], [-10, 12], [-6, -8], [-4, -24], [2, -30], [6, -24], [4, -10], [8, 10], [12, 30], [8, 52]]);
  const head = pen.circle(1, -32, 4.6);
  const crest = [-4, 0, 4].map((dx) => `M${pen.xy(1, -36)}L${pen.xy(1 + dx, -46)}`).join("");
  const crestTips = [-4, 0, 4].map((dx) => pen.circle(1 + dx, -47, 1.5)).join("");
  const beak = pen.poly([[-3, -33], [-9, -31], [-3, -30]]);
  return [
    pen.engrave(fan, { angle: 90, spacing: 3.6, width: 0.35, outline: 1.1 }),
    pen.line(quills, { color: pen.palette.accent, width: 0.7 }),
    pen.engrave(eyes, { angle: 45, spacing: 1.2, width: 0.4, outline: 0.9 }),
    pen.solid(pupils),
    pen.engrave(body, { angle: 20, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1.2 }),
    pen.engrave(head, { angle: 20, spacing: 1.2, color: pen.palette.ink, width: 0.4, outline: 1 }),
    pen.line(crest, { width: 0.9 }),
    pen.solid(crestTips + beak),
    pen.solid(pen.circle(-0.5, -33, 1), pen.palette.bg),
  ].join("");
};

/** Pakistan: the Minar-e-Pakistan, rising from its flower of a platform. */
const pakistan: NationalSymbol = (pen) => {
  const platform = pen.smooth([[-50, 56], [-42, 44], [-26, 40], [-14, 32], [14, 32], [26, 40], [42, 44], [50, 56]]);
  const shaft = pen.poly([[-10, 32], [10, 32], [5, -46], [-5, -46]]);
  const flutes = [-6, -3, 0, 3, 6].map((x) => `M${pen.xy(x, 30)}L${pen.xy(x * 0.5, -44)}`).join("");
  const balconies = [[-8, 6], [-26, 4.8], [-40, 4]].map(([y, half]) => pen.poly([[-half - 3, y], [half + 3, y], [half + 2, y + 3], [-half - 2, y + 3]])).join("");
  const dome = pen.smooth([[-5, -46], [-5, -52], [0, -58], [5, -52], [5, -46]]);
  return [
    pen.engrave(platform, { angle: 0, spacing: 2.2, width: 0.45, outline: 1.2 }),
    pen.line(`M${pen.xy(-34, 48)}Q${pen.xy(-20, 38)} ${pen.xy(-12, 40)}M${pen.xy(34, 48)}Q${pen.xy(20, 38)} ${pen.xy(12, 40)}`, { width: 0.9 }),
    pen.engrave(shaft, { angle: 90, spacing: 3, width: 0.4, outline: 1.2 }),
    pen.line(flutes, { color: pen.palette.accent, width: 0.8 }),
    pen.engrave(balconies, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.4, outline: 0.9 }),
    pen.engrave(dome, { angle: 30, spacing: 1.2, width: 0.4, outline: 1 }),
    pen.line(`M${pen.xy(0, -58)}L${pen.xy(0, -66)}`, { width: 1.2 }),
    ground(pen, -58, 58, 58),
  ].join("");
};

/** Indonesia: a wayang shadow puppet, cut and pierced, on its rods. */
const indonesia: NationalSymbol = (pen) => {
  // In profile as the puppets are: the long nose, the curled crown, a slender body, the
  // wrapped cloth falling to a point in front, and arms long enough to reach the knees.
  const figure = pen.smooth([
    [-4, -34], [-6, -30], [-4, -26], [-16, -22], [-12, -12], [-8, -2], [-12, 8], [-18, 28], [-26, 48], [-14, 50], [-6, 44], [2, 52],
    [14, 50], [12, 30], [10, 8], [8, -2], [12, -12], [14, -22], [4, -26], [4, -34],
  ]);
  const head = pen.poly([[3, -34], [-3, -35], [-9, -38], [-22, -42], [-9, -44], [-6, -50], [0, -52], [5, -47], [4, -40]]);
  const crown = pen.poly([[-5, -51], [-4, -60], [0, -56], [3, -66], [6, -58], [11, -64], [10, -52], [6, -46], [0, -52]]);
  const armFront = pen.smooth([[-14, -20], [-22, -4], [-24, 12], [-30, 26]], false);
  const armBack = pen.smooth([[12, -20], [20, -4], [22, 12], [28, 26]], false);
  const holes = [
    [0, -18], [-6, -14], [6, -14], [0, -10], [-4, -6], [4, -6], [0, 4], [-6, 12], [6, 12], [0, 18], [-10, 24], [-4, 28], [4, 28],
    [-14, 36], [-8, 38], [0, 38], [8, 38], [-4, 46], [6, 46],
  ].map(([x, y]) => pen.circle(x, y, 1.2)).join("");
  const rods = `M${pen.xy(-30, 26)}L${pen.xy(-38, 62)}M${pen.xy(28, 26)}L${pen.xy(36, 62)}M${pen.xy(0, 50)}L${pen.xy(0, 66)}`;
  return [
    pen.line(rods, { color: pen.palette.accent, width: 1.2 }),
    pen.line(armBack, { width: 2.6 }),
    pen.engrave(figure, { angle: 45, spacing: 1.4, color: pen.palette.ink, width: 0.55, outline: 1.2 }),
    pen.solid(holes, pen.palette.bg),
    pen.engrave(head, { angle: 45, spacing: 1.4, color: pen.palette.ink, width: 0.55, outline: 1.1 }),
    pen.engrave(crown, { angle: 0, spacing: 1.3, width: 0.45, outline: 1 }),
    pen.line(armFront, { width: 2.6 }),
    pen.solid(pen.circle(-4, -42, 1.2), pen.palette.bg),
  ].join("");
};

/** Iran: Persepolis, a column with its twin-bull capital by a gateway. */
const iran: NationalSymbol = (pen) => {
  // A column of the Apadana, crowned with its capital of two bulls back to back, beside a
  // gateway's frame, on the terrace steps.
  const cx = -24;
  const column = pen.poly([[cx - 5, 50], [cx + 5, 50], [cx + 4, -26], [cx - 4, -26]]);
  const flutes = [-2.5, 0, 2.5].map((dx) => `M${pen.xy(cx + dx, 48)}L${pen.xy(cx + dx * 0.8, -24)}`).join("");
  const bell = pen.smooth([[cx - 4, -26], [cx - 10, -30], [cx - 9, -34], [cx + 9, -34], [cx + 10, -30], [cx + 4, -26]]);
  const bulls = pen.smooth([
    [cx - 18, -36], [cx - 24, -38], [cx - 30, -44], [cx - 28, -50], [cx - 22, -50], [cx - 16, -46], [cx - 8, -46], [cx - 4, -42], [cx, -44],
    [cx + 4, -42], [cx + 8, -46], [cx + 16, -46], [cx + 22, -50], [cx + 28, -50], [cx + 30, -44], [cx + 24, -38], [cx + 18, -36],
  ]);
  const horns = `M${pen.xy(cx - 24, -50)}Q${pen.xy(cx - 22, -58)} ${pen.xy(cx - 16, -58)}M${pen.xy(cx + 24, -50)}Q${pen.xy(cx + 22, -58)} ${pen.xy(cx + 16, -58)}`;
  const legs = pen.poly([[cx - 22, -36], [cx - 17, -36], [cx - 17, -32], [cx - 22, -32]]) + pen.poly([[cx + 17, -36], [cx + 22, -36], [cx + 22, -32], [cx + 17, -32]]);
  const base = pen.poly([[cx - 9, 50], [cx + 9, 50], [cx + 7, 44], [cx - 7, 44]]);
  const gate = pen.poly([[10, 50], [54, 50], [54, -20], [10, -20]]);
  const opening = pen.poly([[20, 50], [44, 50], [44, 2], [20, 2]]);
  const lintel = pen.poly([[6, -20], [58, -20], [58, -28], [6, -28]]);
  const steps = [0, 1, 2].map((i) => pen.poly([[-60 + i * 2, 58 - i * 3], [60 - i * 2, 58 - i * 3], [60 - i * 2, 55 - i * 3], [-60 + i * 2, 55 - i * 3]])).join("");
  return [
    pen.engrave(steps, { angle: 0, spacing: 1.2, width: 0.4, outline: 0.8 }),
    pen.engrave(gate, { angle: 0, spacing: 2.6, width: 0.45, outline: 1.2 }),
    pen.solid(opening, pen.palette.bg),
    pen.line(opening, { width: 1 }),
    pen.engrave(lintel, { angle: 0, spacing: 1.4, color: pen.palette.ink, width: 0.4, outline: 1 }),
    pen.engrave(column, { angle: 90, spacing: 3, width: 0.4, outline: 1.1 }),
    pen.line(flutes, { color: pen.palette.accent, width: 0.7 }),
    pen.engrave(base, { angle: 0, spacing: 1.2, width: 0.4, outline: 0.9 }),
    pen.engrave(bell, { angle: 90, spacing: 1.4, width: 0.4, outline: 1 }),
    pen.engrave(legs, { angle: 90, spacing: 1, color: pen.palette.ink, width: 0.4, outline: 0.8 }),
    pen.engrave(bulls, { angle: 30, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1.1 }),
    pen.line(horns, { width: 1.3 }),
    pen.solid(pen.circle(cx - 25, -45, 1) + pen.circle(cx + 25, -45, 1), pen.palette.bg),
  ].join("");
};

/** Australia: the kangaroo, upright on its tail. */
const australia: NationalSymbol = (pen) => {
  // Upright and leaning forward: the small head and forearms, the heavy haunch, the long
  // hind foot flat on the ground, and the tail it rests on.
  const body = pen.smooth([
    [-30, -38], [-22, -46], [-14, -44], [-10, -38], [-4, -28], [6, -12], [14, 4], [24, 16], [28, 32], [22, 44], [16, 50], [22, 56], [-12, 56],
    [-14, 52], [0, 48], [2, 40], [-2, 28], [-6, 14], [-10, 0], [-14, -12], [-18, -24], [-24, -30], [-31, -33],
  ]);
  const ears = pen.poly([[-17, -45], [-15, -58], [-11, -44]]) + pen.poly([[-13, -44], [-8, -55], [-7, -42]]);
  const tail = limb(pen, [[20, 44, 10], [34, 52, 7], [48, 56, 4], [60, 57, 1]]);
  const forearm = pen.smooth([[-12, -14], [-20, -8], [-24, 0], [-21, 2]], false);
  return [
    ground(pen, -58, 62, 58),
    pen.engrave(tail, { angle: 10, spacing: 2, width: 0.45, outline: 1.1 }),
    pen.engrave(body, { angle: 70, spacing: 2.2, width: 0.45, outline: 1.3 }),
    pen.engrave(ears, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.4, outline: 0.9 }),
    pen.line(`M${pen.xy(22, 26)}Q${pen.xy(14, 34)} ${pen.xy(10, 46)}`, { width: 1 }),
    pen.line(forearm, { width: 2.4 }),
    pen.solid(pen.circle(-20, -40, 1.4)),
    pen.solid(pen.circle(-30, -35, 1.3)),
  ].join("");
};

/** New Zealand: the silver fern, its frond unfurling. */
const newZealand: NationalSymbol = (pen) => {
  const stem = quadPoints([-14, 60], [-30, 0], [18, -62], 28);
  const leaflets: string[] = [];
  for (let i = 1; i < stem.length - 1; i += 1) {
    const [x, y] = stem[i];
    const [nx, ny] = stem[i + 1];
    const heading = Math.atan2(ny - y, nx - x);
    const size = 22 * Math.sin((Math.PI * i) / stem.length) + 3;
    for (const side of [-1, 1]) {
      const a = heading + side * 1.25;
      leaflets.push(blade(pen, [x, y], [x + size * Math.cos(a), y + size * Math.sin(a)], size * 0.28));
    }
  }
  const koru = pen.smooth([[18, -62], [26, -60], [28, -52], [22, -48], [18, -52], [21, -55]], false);
  return [
    pen.engrave(leaflets.join(""), { angle: 45, spacing: 1.3, width: 0.4, outline: 0.8 }),
    pen.line(pen.smooth(stem, false) + koru, { width: 1.6 }),
  ].join("");
};

/** Nigeria: the talking drum, its cords drawn, the beater beside it. */
const nigeria: NationalSymbol = (pen) => {
  const drum = pen.smooth([[-24, -40], [-14, -10], [-10, 0], [-14, 10], [-24, 40], [24, 40], [14, 10], [10, 0], [14, -10], [24, -40]]);
  const heads = pen.smooth([[-26, -40], [0, -46], [26, -40], [0, -34]]) + pen.smooth([[-26, 40], [0, 34], [26, 40], [0, 46]]);
  const cords = Array.from({ length: 11 }, (_, i) => {
    const x = -22 + i * 4.4;
    const mid = x * 0.4;
    return `M${pen.xy(x, -38)}L${pen.xy(mid, 0)}L${pen.xy(x, 38)}`;
  }).join("");
  const beater = limb(pen, [[30, 56, 3], [44, 10, 2.6], [50, -20, 2.4]]);
  const tip = pen.smooth([[46, -22], [50, -30], [56, -26], [54, -18]]);
  return [
    pen.engrave(drum, { angle: 0, spacing: 3.4, width: 0.4, outline: 1.2 }),
    pen.line(cords, { color: pen.palette.accent, width: 0.9 }),
    pen.engrave(heads, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.4, outline: 1.1 }),
    pen.engrave(beater, { angle: 70, spacing: 1.2, color: pen.palette.ink, width: 0.4, outline: 1 }),
    pen.engrave(tip, { angle: 0, spacing: 1.2, width: 0.4, outline: 1 }),
    ground(pen, -40, 58, 58),
  ].join("");
};

/** South Africa: the king protea. */
const southAfrica: NationalSymbol = (pen) => {
  const bracts = Array.from({ length: 11 }, (_, i) => {
    const degrees = -160 + i * 14;
    const a = (degrees * Math.PI) / 180;
    const length = 54 - Math.abs(i - 5) * 2.6;
    return blade(pen, [0, 14], [length * Math.cos(a), 14 + length * Math.sin(a)], 16, 0.55);
  });
  const dome = pen.smooth([[-26, 8], [-23, -14], [-10, -28], [10, -28], [23, -14], [26, 8]]);
  const florets = Array.from({ length: 30 }, (_, i) => {
    const row = Math.floor(i / 6);
    const x = -14 + (i % 6) * 5.6 + (row % 2) * 2.4;
    const y = 0 - row * 5;
    return x * x + (y + 8) * (y + 8) < 420 ? `M${pen.xy(x, y)}L${pen.xy(x * 0.6, y - 3)}` : "";
  }).join("");
  const stem = limb(pen, [[0, 16, 4.4], [0, 38, 4], [2, 62, 3.6]]);
  const leaves = blade(pen, [0, 36], [-30, 50], 11) + blade(pen, [1, 44], [30, 58], 11);
  return [
    pen.engrave(stem, { angle: 90, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.engrave(leaves, { angle: 30, spacing: 1.8, width: 0.45, outline: 1 }),
    ...bracts.map((d, i) => pen.engrave(d, { angle: -160 + i * 14 + 90, spacing: 2.2, width: 0.45, outline: 1.1 })),
    pen.engrave(dome, { angle: 0, spacing: 5, width: 0.3, outline: 1.2 }),
    pen.line(florets, { color: pen.palette.accent, width: 0.9 }),
  ].join("");
};

export const ASIA_OCEANIA_AFRICA_SYMBOLS: Readonly<Record<string, NationalSymbol>> = {
  cn: china,
  jp: japan,
  kr: southKorea,
  ph: philippines,
  in: india,
  pk: pakistan,
  id: indonesia,
  ir: iran,
  au: australia,
  nz: newZealand,
  ng: nigeria,
  za: southAfrica,
};
