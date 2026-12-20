import { ground, quadPoints, type NationalSymbol, type Pen } from "@/lib/certificate/themes/designs/national/kit";
import { limbPoints } from "@/lib/certificate/themes/engrave";

// Oceania.
// Where a flag or arms carries the first thing that comes to mind, something
// else of the country's is drawn: Kiribati's and Nauru's frigatebird, Papua New Guinea's
// bird of paradise and kundu drum, Tuvalu's meeting house, Vanuatu's tusk and namele.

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

/** A palm of the islands: a leaning trunk and its fronds. */
function palm(pen: Pen, base: Pt, top: Pt, size: number): string {
  const trunk = limb(pen, [[base[0], base[1], size * 0.34], [(base[0] + top[0]) / 2 + size * 0.2, (base[1] + top[1]) / 2, size * 0.28], [top[0], top[1], size * 0.22]]);
  const fronds = [200, 235, 270, 305, 340, 20].map((degrees) => {
    const a = (degrees * Math.PI) / 180;
    const tip: Pt = [top[0] + size * 2.2 * Math.cos(a), top[1] + size * 1.6 * Math.sin(a) + size * 0.5];
    return blade(pen, top, tip, size * 0.5, 0.4);
  }).join("");
  return pen.engrave(trunk, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.4, outline: 0.8 }) + pen.engrave(fronds, { angle: 30, spacing: 1.2, width: 0.4, outline: 0.8 });
}

/** Fiji: a tabua, the polished whale's tooth on its braided cord. */
const fiji: NationalSymbol = (pen) => {
  // The tooth lies on its side, a thick crescent from its broad root to its point, the cord
  // tied at both ends and looping over it.
  const spine = quadPoints([-42, 30], [0, -14], [46, 30], 16);
  const tooth = pen.poly(limbPoints(spine.map(([x, y], i) => [x, y, Math.max(1.6, 26 - i * 1.6)] as const)));
  const shine = pen.smooth(quadPoints([-32, 14], [0, -16], [36, 20], 6), false);
  const root = pen.smooth([[-50, 24], [-42, 18], [-34, 26], [-38, 40], [-48, 38]]);
  const cord = `M${pen.xy(-46, 22)}C${pen.xy(-64, -44)} ${pen.xy(40, -64)} ${pen.xy(44, 26)}`;
  const plait = quadPoints([-54, -14], [-6, -64], [40, -18], 14).map(([x, y]) => `M${pen.xy(x - 1.8, y - 1.8)}L${pen.xy(x + 1.8, y + 1.8)}`).join("");
  const mat = pen.poly([[-60, 40], [60, 40], [56, 54], [-56, 54]]);
  const weave = Array.from({ length: 12 }, (_, i) => `M${pen.xy(-56 + i * 10, 40)}L${pen.xy(-52 + i * 10, 54)}`).join("");
  return [
    pen.engrave(mat, { angle: 0, spacing: 3, width: 0.35, outline: 1 }),
    pen.line(weave, { color: pen.palette.accent, width: 0.8 }),
    pen.line(cord, { color: pen.palette.accent, width: 2.6 }),
    pen.line(plait, { width: 0.8 }),
    pen.engrave(tooth, { angle: 60, spacing: 2.4, width: 0.4, outline: 1.3 }),
    pen.line(shine, { color: pen.palette.bg, width: 2 }),
    pen.engrave(root, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.4, outline: 1 }),
  ].join("");
};

/** Kiribati: te wa, the outrigger canoe, under its sail. */
const kiribati: NationalSymbol = (pen) => {
  const hull = pen.smooth([[-56, 24], [-40, 32], [30, 32], [54, 22], [30, 28], [-40, 28]]);
  const float = pen.smooth([[-40, 44], [-30, 47], [24, 47], [34, 43], [24, 45], [-30, 45]]);
  const booms = [-20, 14].map((x) => `M${pen.xy(x, 28)}L${pen.xy(x - 2, 45)}`).join("");
  const sail = pen.poly([[-2, 22], [-44, -40], [30, -52]]);
  const seams = [0.25, 0.5, 0.75].map((t) => `M${pen.xy(-2, 22)}L${pen.xy(-44 + t * 74, -40 - t * 12)}`).join("");
  const mast = `M${pen.xy(-2, 24)}L${pen.xy(-8, -30)}`;
  return [
    pen.engrave(sail, { angle: 70, spacing: 2, width: 0.4, outline: 1.2 }),
    pen.line(seams, { color: pen.palette.accent, width: 0.8 }),
    pen.line(mast, { width: 1.6 }),
    pen.line(booms, { width: 1.3 }),
    pen.engrave(float, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.engrave(hull, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1.1 }),
    waves(pen, [36, 52, 58]),
  ].join("");
};

/** The Marshall Islands: a stick chart, the swells in curved sticks and the islands in shells. */
const marshallIslands: NationalSymbol = (pen) => {
  const frame = pen.poly([[-50, -48], [50, -48], [50, 48], [-50, 48]]);
  const sticks = [
    `M${pen.xy(-50, -48)}L${pen.xy(50, 48)}`,
    `M${pen.xy(50, -48)}L${pen.xy(-50, 48)}`,
    `M${pen.xy(0, -48)}L${pen.xy(0, 48)}`,
    `M${pen.xy(-50, 0)}L${pen.xy(50, 0)}`,
  ].join("");
  const swells = [
    pen.smooth([[-50, -24], [-20, -34], [10, -28], [50, -40]], false),
    pen.smooth([[-50, 26], [-16, 14], [20, 22], [50, 10]], false),
    pen.smooth([[-30, -48], [-22, -10], [-34, 20], [-26, 48]], false),
    pen.smooth([[28, -48], [36, -16], [24, 16], [34, 48]], false),
  ].join("");
  const shells = [[-22, -32], [10, -28], [0, 0], [-16, 16], [22, 20], [-30, 32], [34, -16]].map(([x, y]) => pen.smooth([[x - 3, y], [x, y - 3.4], [x + 3, y], [x, y + 3.4]])).join("");
  const ties = [[-50, -48], [50, -48], [-50, 48], [50, 48], [0, 0], [0, -48], [0, 48], [-50, 0], [50, 0]].map(([x, y]) => pen.circle(x, y, 2)).join("");
  return [
    pen.line(frame, { width: 2.4 }),
    pen.line(sticks, { width: 1.6 }),
    pen.line(swells, { color: pen.palette.accent, width: 1.8 }),
    pen.solid(ties, pen.palette.accent),
    pen.engrave(shells, { angle: 45, spacing: 1, width: 0.4, outline: 1 }),
  ].join("");
};

/** Micronesia: a rai stone of Yap, the great disc of stone money, against a palm. */
const micronesia: NationalSymbol = (pen) => {
  const disc = ellipse(pen, -6, 8, 40, 42, 32);
  const hole = ellipse(pen, -6, 8, 9, 10, 16);
  const rim = ellipse(pen, -6, 8, 34, 36, 32);
  const ground2 = pen.smooth([[-62, 48], [-20, 44], [20, 46], [62, 44], [60, 56], [-60, 56]]);
  return [
    palm(pen, [44, 48], [38, -30], 9),
    pen.engrave(disc, { angle: 60, spacing: 1.6, color: pen.palette.ink, width: 0.45, outline: 1.3 }),
    pen.line(rim, { color: pen.palette.bg, width: 1 }),
    pen.solid(hole, pen.palette.bg),
    pen.line(hole, { width: 1.2 }),
    pen.engrave(ground2, { angle: 0, spacing: 3, width: 0.35, outline: 1 }),
  ].join("");
};

/** Nauru: the coral pinnacles standing on the shore. */
const nauru: NationalSymbol = (pen) => {
  const pinnacle = (x: number, height: number, width: number, lean: number) => pen.smooth([
    [x - width, 30], [x - width * 0.8 + lean, 30 - height * 0.4], [x - width * 0.4 + lean * 1.4, 30 - height * 0.85], [x + lean * 1.6, 30 - height],
    [x + width * 0.5 + lean, 30 - height * 0.7], [x + width * 0.7, 30 - height * 0.3], [x + width, 30],
  ]);
  const rocks = pinnacle(-40, 34, 10, 1) + pinnacle(-18, 54, 11, -1) + pinnacle(4, 40, 9, 2) + pinnacle(26, 58, 12, -2) + pinnacle(46, 32, 9, 1);
  const pits = [[-20, 0], [-16, 14], [24, -10], [28, 6], [2, 10], [-40, 14], [46, 16]].map(([x, y]) => ellipse(pen, x, y, 1.8, 2.6, 10)).join("");
  const sand = pen.poly([[-64, 30], [64, 30], [62, 40], [-62, 40]]);
  return [
    pen.engrave(rocks, { angle: 70, spacing: 1.6, color: pen.palette.ink, width: 0.45, outline: 1.2 }),
    pen.solid(pits, pen.palette.bg),
    pen.engrave(sand, { angle: 0, spacing: 3, width: 0.35, outline: 1 }),
    waves(pen, [46, 53]),
  ].join("");
};

/** Palau: the Rock Islands, green domes undercut by the sea. */
const palau: NationalSymbol = (pen) => {
  const island = (x: number, y: number, width: number, height: number) => {
    const crown = Array.from({ length: 15 }, (_, i): [number, number] => {
      const a = Math.PI + (i / 14) * Math.PI;
      const bump = i % 2 === 0 ? 1 : 0.9;
      return [x + (width / 2) * Math.cos(a) * bump, y - height * 0.3 + height * 0.7 * Math.sin(a) * bump];
    });
    return pen.smooth([[x - width * 0.32, y], ...crown, [x + width * 0.32, y]]);
  };
  const far = island(-34, 4, 34, 26) + island(30, 0, 40, 30);
  const near = island(-4, 24, 44, 34) + island(46, 26, 22, 18);
  const lagoon = pen.poly([[-64, 4], [64, 4], [62, 40], [-62, 40]]);
  return [
    pen.engrave(lagoon, { angle: 0, spacing: 3, width: 0.35, outline: 0 }),
    pen.engrave(far, { angle: 45, spacing: 2.4, width: 0.4, outline: 1.1 }),
    pen.engrave(near, { angle: -45, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1.2 }),
    pen.line(`M${pen.xy(-24, 25)}Q${pen.xy(-4, 30)} ${pen.xy(16, 25)}M${pen.xy(38, 27)}Q${pen.xy(46, 30)} ${pen.xy(54, 27)}`, { width: 1.2 }),
    waves(pen, [34, 44, 52]),
  ].join("");
};

/** Papua New Guinea: a lakatoi of the Hiri voyages, hulls lashed together under crab-claw sails. */
const papuaNewGuinea: NationalSymbol = (pen) => {
  const deck = pen.poly([[-54, 22], [54, 22], [50, 28], [-50, 28]]);
  const hulls = [30, 36].map((y) => pen.smooth([[-50, y - 4], [-40, y + 2], [40, y + 2], [50, y - 4], [40, y - 1], [-40, y - 1]])).join("");
  const claw = (x: number, height: number, lean: number) => pen.smooth([
    [x - 2, 20], [x - 12 + lean * 0.4, 20 - height * 0.3], [x - 19 + lean, 20 - height * 0.62], [x - 17 + lean, 20 - height * 0.86],
    [x - 8 + lean, 20 - height], [x - 10 + lean, 20 - height * 0.86], [x - 7 + lean, 20 - height * 0.5], [x + lean, 20 - height * 0.66],
    [x + 7 + lean, 20 - height * 0.84], [x + 12 + lean, 20 - height * 0.8], [x + 9 + lean, 20 - height * 0.58], [x + 4, 20 - height * 0.28], [x + 2, 20],
  ]);
  const sails = claw(-18, 70, -2) + claw(22, 62, 4);
  const house = pen.poly([[-10, 22], [10, 22], [10, 12], [0, 6], [-10, 12]]);
  return [
    pen.engrave(sails, { angle: 80, spacing: 1.8, color: pen.palette.accent, width: 0.55, outline: 1.2 }),
    pen.engrave(house, { angle: 90, spacing: 1.4, width: 0.4, outline: 1 }),
    pen.engrave(deck, { angle: 90, spacing: 1.4, color: pen.palette.ink, width: 0.4, outline: 1 }),
    pen.engrave(hulls, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1 }),
    waves(pen, [44, 52, 58]),
  ].join("");
};

/** Samoa: a fale, open on every side, its domed roof on a ring of posts. */
const samoa: NationalSymbol = (pen) => {
  const roof = pen.smooth([[-52, 0], [-44, -24], [-24, -40], [0, -44], [24, -40], [44, -24], [52, 0], [0, 4]]);
  const thatch = [-36, -20, -4, 12, 28].map((x) => `M${pen.xy(x * 0.4, -42)}Q${pen.xy(x * 1.1, -20)} ${pen.xy(x * 1.3, 0)}`).join("");
  const posts = [-46, -30, -14, 0, 14, 30, 46].map((x) => pen.poly([[x - 1.6, 2], [x + 1.6, 2], [x + 1.6, 36], [x - 1.6, 36]])).join("");
  const platform = pen.poly([[-58, 36], [58, 36], [54, 46], [-54, 46]]);
  return [
    palm(pen, [-56, 44], [-50, -20], 6),
    pen.engrave(posts, { angle: 90, spacing: 1, color: pen.palette.ink, width: 0.4, outline: 0.9 }),
    pen.engrave(platform, { angle: 0, spacing: 1.6, color: pen.palette.ink, width: 0.4, outline: 1.1 }),
    pen.engrave(roof, { angle: 80, spacing: 1.6, width: 0.45, outline: 1.3 }),
    pen.line(thatch, { color: pen.palette.ink, width: 0.8, opacity: 0.8 }),
    ground(pen, -62, 62, 50),
  ].join("");
};

/** Solomon Islands: shell money, strings of red and white shell discs. */
const solomonIslands: NationalSymbol = (pen) => {
  const strands = [-28, -14, 0, 14, 28].map((x, i) => quadPoints([x * 0.6, -50], [x * 1.3, 0], [x, 44 + (i % 2) * 4], 20));
  const discs = strands.map((points, s) => points.map(([x, y], i) => pen.circle(x, y, 2.2 + ((i + s) % 3 === 0 ? 0.4 : 0))).join(""));
  const red = discs.filter((_, s) => s % 2 === 0).join("");
  const white = discs.filter((_, s) => s % 2 === 1).join("");
  const bar = pen.poly([[-30, -56], [30, -56], [28, -48], [-28, -48]]);
  const ends = [-28, -14, 0, 14, 28].map((x, i) => pen.smooth([[x - 4, 46 + (i % 2) * 4], [x, 56 + (i % 2) * 4], [x + 4, 46 + (i % 2) * 4]])).join("");
  return [
    pen.engrave(bar, { angle: 45, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1.1 }),
    pen.engrave(red, { angle: 0, spacing: 1, color: pen.palette.accent, width: 0.5, outline: 0.8 }),
    pen.engrave(white, { angle: 0, spacing: 3, width: 0.3, outline: 0.8 }),
    pen.engrave(ends, { angle: 90, spacing: 1.2, color: pen.palette.accent, width: 0.45, outline: 0.9 }),
  ].join("");
};

/** Tonga: the Ha'amonga 'a Maui, the trilithon of coral stone. */
const tonga: NationalSymbol = (pen) => {
  const upright = (x: number) => pen.poly([[x - 10, 44], [x + 10, 44], [x + 8, -20], [x - 8, -20]]);
  const lintel = pen.poly([[-40, -20], [40, -20], [38, -32], [-38, -32]]);
  const texture = [[-30, 10], [-26, 24], [-34, -6], [28, 4], [32, 20], [26, -10], [-10, -26], [12, -24]].map(([x, y]) => ellipse(pen, x, y, 1.6, 2.2, 10)).join("");
  const trees = [[-56, 30], [-48, 24], [52, 26], [58, 32]].map(([x, y]) => ellipse(pen, x, y, 8, 12, 16)).join("");
  return [
    pen.engrave(trees, { angle: 45, spacing: 1.6, width: 0.4, outline: 1 }),
    pen.engrave(upright(-28) + upright(28), { angle: 80, spacing: 1.6, color: pen.palette.ink, width: 0.45, outline: 1.2 }),
    pen.engrave(lintel, { angle: 0, spacing: 1.6, color: pen.palette.ink, width: 0.45, outline: 1.2 }),
    pen.solid(texture, pen.palette.bg),
    ground(pen, -62, 62, 46),
  ].join("");
};

/** Tuvalu: a green turtle swimming. */
const tuvalu: NationalSymbol = (pen) => {
  const shell = ellipse(pen, 0, 4, 28, 34, 28);
  const plates = [[0, -18], [0, 4], [0, 26], [-14, -8], [14, -8], [-14, 16], [14, 16]].map(([x, y]) => pen.smooth([[x - 7, y], [x - 4, y - 7], [x + 4, y - 7], [x + 7, y], [x + 4, y + 7], [x - 4, y + 7]])).join("");
  const head = pen.smooth([[-7, -28], [-8, -40], [0, -48], [8, -40], [7, -28]]);
  const flipper = (side: number, front: boolean) => front
    ? blade(pen, [side * 20, -16], [side * 56, -30], 14, 0.4)
    : blade(pen, [side * 18, 30], [side * 34, 48], 10, 0.4);
  const flippers = flipper(-1, true) + flipper(1, true) + flipper(-1, false) + flipper(1, false);
  const bubbles = [[-44, -52], [-50, -44], [48, 40], [54, 30]].map(([x, y]) => pen.circle(x, y, 2)).join("");
  return [
    pen.line(bubbles, { color: pen.palette.accent, width: 0.9 }),
    pen.engrave(flippers, { angle: 30, spacing: 1.3, color: pen.palette.ink, width: 0.45, outline: 1.1 }),
    pen.engrave(head, { angle: 30, spacing: 1.3, color: pen.palette.ink, width: 0.45, outline: 1.1 }),
    pen.engrave(shell, { angle: 60, spacing: 2.4, width: 0.4, outline: 1.3 }),
    pen.engrave(plates, { angle: 0, spacing: 1.3, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.solid(pen.circle(-4, -40, 1.2) + pen.circle(4, -40, 1.2), pen.palette.bg),
  ].join("");
};

/** Vanuatu: Mount Yasur, the volcano that glows at night, its ash plume and its lava. */
const vanuatu: NationalSymbol = (pen) => {
  const cone = pen.poly([[-64, 44], [-36, 18], [-16, -10], [16, -10], [36, 18], [64, 44]]);
  const crater = ellipse(pen, 0, -10, 16, 3.4);
  // The ash rising and widening in one billow, its edge swelling in lobes.
  const plume = pen.smooth(Array.from({ length: 36 }, (_, i): [number, number] => {
    const a = (2 * Math.PI * i) / 36;
    const t = (1 - Math.sin(a)) / 2;
    const swell = 1 + 0.16 * Math.abs(Math.sin(4.5 * a));
    return [2 + (8 + 18 * t) * swell * Math.cos(a), -40 + 26 * Math.sin(a) * swell];
  }));
  const lava = [[-6, -14], [4, -18], [10, -12], [-12, -12]].map(([x, y]) => pen.circle(x, y, 1.6)).join("");
  const flows = `M${pen.xy(-6, -8)}Q${pen.xy(-14, 10)} ${pen.xy(-24, 30)}M${pen.xy(8, -8)}Q${pen.xy(18, 14)} ${pen.xy(30, 34)}`;
  return [
    pen.engrave(plume, { angle: 0, spacing: 3.6, width: 0.3, outline: 1 }),
    pen.engrave(cone, { angle: 60, spacing: 1.6, color: pen.palette.ink, width: 0.45, outline: 1.2 }),
    pen.line(flows, { color: pen.palette.accent, width: 1.6 }),
    pen.solid(crater, pen.palette.accent),
    pen.solid(lava, pen.palette.accent),
    waves(pen, [50, 57]),
  ].join("");
};

export const OCEANIA_SYMBOLS: Readonly<Record<string, NationalSymbol>> = {
  fj: fiji,
  ki: kiribati,
  mh: marshallIslands,
  fm: micronesia,
  nr: nauru,
  pw: palau,
  pg: papuaNewGuinea,
  ws: samoa,
  sb: solomonIslands,
  to: tonga,
  tv: tuvalu,
  vu: vanuatu,
};
