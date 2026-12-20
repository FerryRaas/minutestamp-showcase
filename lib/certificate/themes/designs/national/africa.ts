import { ground, quadPoints, type NationalSymbol, type Pen } from "@/lib/certificate/themes/designs/national/kit";
import { limbPoints } from "@/lib/certificate/themes/engrave";

// Africa's symbols.
// Twenty-two countries keep the star, with no symbol both safe and known abroad.
// Kenya's shield, Lesotho's hat and Uganda's crane were set aside as their flags carry them,
// Senegal's baobab and Namibia's oryx as their arms do, and Djenné and Lalibela as places of
// worship.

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

/** An acacia of the savanna, its crown flat. */
function acacia(pen: Pen, x: number, base: number, height: number, spread: number): string {
  const trunk = limb(pen, [[x, base, 4], [x + 2, base - height * 0.5, 3], [x - spread * 0.3, base - height * 0.85, 1.6]]) + limb(pen, [[x + 2, base - height * 0.5, 2.6], [x + spread * 0.35, base - height * 0.88, 1.4]]);
  const crown = pen.smooth([[x - spread, base - height * 0.86], [x - spread * 0.6, base - height * 1.02], [x, base - height * 1.06], [x + spread * 0.6, base - height * 1.02], [x + spread, base - height * 0.86], [x, base - height * 0.8]]);
  return [pen.engrave(trunk, { angle: 90, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 0.9 }), pen.engrave(crown, { angle: 0, spacing: 1.6, width: 0.45, outline: 1 })].join("");
}

/** Angola: the giant sable antelope, the palanca negra, its horns swept back. */
const angola: NationalSymbol = (pen) => {
  const figure = pen.smooth([
    [-22, -14], [-6, -12], [14, -10], [28, -10], [36, 0], [34, 14], [24, 20], [0, 20], [-18, 18], [-28, 8], [-34, -8], [-38, -24],
    [-34, -34], [-28, -26],
  ]);
  const head = pen.smooth([[-38, -38], [-44, -30], [-52, -14], [-56, -6], [-50, -4], [-42, -16], [-32, -26], [-32, -36]]);
  const horn = (dx: number) => limb(pen, [[-36 + dx, -38, 3.6], [-30 + dx, -54, 3], [-16 + dx, -63, 2.2], [0 + dx, -63, 1.2], [10 + dx, -58, 0.4]]);
  const ear = pen.poly([[-32, -34], [-22, -40], [-30, -30]]);
  const leg = (x: number) => limb(pen, [[x, 16, 5], [x, 34, 3.2], [x, 54, 2.8]]);
  const tail = pen.smooth([[35, -2], [38, 8], [40, 20]], false);
  return [
    ground(pen, -58, 56, 56),
    pen.engrave(horn(5), { angle: 20, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 0.9 }),
    pen.engrave(leg(-12) + leg(28), { angle: 90, spacing: 1.2, color: pen.palette.ink, width: 0.5, outline: 0.9 }),
    pen.line(tail, { width: 1.6 }),
    pen.engrave(figure, { angle: 20, spacing: 1.5, color: pen.palette.ink, width: 0.55, outline: 1.3 }),
    pen.engrave(leg(-20) + leg(20), { angle: 90, spacing: 1.2, color: pen.palette.ink, width: 0.5, outline: 0.9 }),
    pen.engrave(head, { angle: 20, spacing: 1.5, color: pen.palette.ink, width: 0.55, outline: 1.2 }),
    pen.engrave(ear, { angle: 0, spacing: 1, color: pen.palette.ink, width: 0.4, outline: 0.9 }),
    pen.line(`M${pen.xy(-41, -28)}L${pen.xy(-51, -9)}`, { color: pen.palette.bg, width: 1.4 }),
    pen.line(`M${pen.xy(-18, 16)}Q${pen.xy(4, 22)} ${pen.xy(26, 16)}`, { color: pen.palette.bg, width: 1.2 }),
    pen.engrave(horn(0), { angle: 20, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 0.9 }),
    pen.solid(pen.circle(-40, -31, 1.3), pen.palette.bg),
  ].join("");
};

/** Benin: the stilt houses of Ganvié over the lake. */
const benin: NationalSymbol = (pen) => {
  const hut = (x: number, floor: number, width: number) => {
    const half = width / 2;
    const stilts = [-half + 2, 0, half - 2].map((dx) => `M${pen.xy(x + dx, floor)}L${pen.xy(x + dx, 48)}`).join("");
    const walls = pen.poly([[x - half, floor], [x + half, floor], [x + half, floor - 14], [x - half, floor - 14]]);
    const roof = pen.poly([[x - half - 4, floor - 14], [x + half + 4, floor - 14], [x, floor - 30]]);
    return [pen.line(stilts, { width: 1.3 }), pen.engrave(walls, { angle: 90, spacing: 1.8, width: 0.45, outline: 1 }), pen.engrave(roof, { angle: 70, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1 })].join("");
  };
  const pirogue = pen.smooth([[-30, 46], [-20, 52], [10, 52], [22, 46], [10, 49], [-20, 49]]);
  return [
    hut(-32, 20, 26), hut(8, 12, 30), hut(42, 22, 20),
    waves(pen, [48, 54, 60]),
    pen.engrave(pirogue, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.line(`M${pen.xy(-4, 50)}L${pen.xy(4, 30)}`, { width: 1.2 }),
  ].join("");
};

/** Botswana: a woven basket, its pattern of triangles. */
const botswana: NationalSymbol = (pen) => {
  const basket = pen.smooth([[-44, -10], [-40, 16], [-26, 38], [0, 46], [26, 38], [40, 16], [44, -10]], false) + "Z";
  const rim = pen.smooth([[-44, -10], [0, -18], [44, -10], [0, -2]]);
  const band = (y: number, size: number) => Array.from({ length: Math.floor(80 / size) }, (_, i) => {
    const x = -40 + i * size + (y > 20 ? 6 : 0);
    const half = Math.sqrt(Math.max(0, 1 - ((y - 10) / 40) ** 2));
    if (Math.abs(x + size / 2) > 40 * half + 2) return "";
    return pen.poly([[x, y], [x + size, y], [x + size / 2, y - size * 0.8]]);
  }).join("");
  return [
    pen.engrave(basket, { angle: 0, spacing: 2, width: 0.45, outline: 1.3 }),
    pen.solid(band(6, 8) + band(26, 7), pen.palette.ink),
    pen.engrave(rim, { angle: 90, spacing: 1.4, width: 0.45, outline: 1.1 }),
    ground(pen, -50, 50, 50),
  ].join("");
};

/** Burundi: the royal drum, its hide pegged on. */
const burundi: NationalSymbol = (pen) => {
  const drum = pen.smooth([[-24, -30], [-22, 0], [-16, 30], [-12, 50], [12, 50], [16, 30], [22, 0], [24, -30]], false) + "Z";
  const head = pen.smooth([[-26, -30], [0, -38], [26, -30], [0, -22]]);
  const pegs = Array.from({ length: 9 }, (_, i) => {
    const x = -22 + i * 5.5;
    return pen.poly([[x - 1.4, -24], [x + 1.4, -24], [x + 1, -14], [x - 1, -14]]);
  }).join("");
  const lacing = Array.from({ length: 8 }, (_, i) => `M${pen.xy(-20 + i * 5.5, -14)}L${pen.xy(-17 + i * 5.5, -6)}L${pen.xy(-14 + i * 5.5, -14)}`).join("");
  const sticks = limb(pen, [[-40, -54, 2.6], [-10, -28, 2.2]]) + limb(pen, [[40, -54, 2.6], [10, -28, 2.2]]);
  return [
    pen.engrave(drum, { angle: 0, spacing: 2.2, width: 0.45, outline: 1.3 }),
    pen.engrave(head, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.4, outline: 1.1 }),
    pen.solid(pegs),
    pen.line(lacing, { color: pen.palette.accent, width: 0.9 }),
    pen.engrave(sticks, { angle: 45, spacing: 1, color: pen.palette.ink, width: 0.4, outline: 0.9 }),
    ground(pen, -46, 46, 52),
  ].join("");
};

/** Chad: a natural arch of the Ennedi. */
const chad: NationalSymbol = (pen) => {
  const arch = `M${pen.xy(-56, 50)}L${pen.xy(-48, -10)}Q${pen.xy(-40, -44)} ${pen.xy(0, -48)}Q${pen.xy(40, -44)} ${pen.xy(50, -6)}L${pen.xy(56, 50)}L${pen.xy(34, 50)}Q${pen.xy(34, -20)} ${pen.xy(0, -24)}Q${pen.xy(-32, -20)} ${pen.xy(-34, 50)}Z`;
  const dunes = pen.smooth([[-64, 50], [-40, 40], [-10, 46], [20, 38], [50, 46], [64, 44], [64, 58], [-64, 58]]);
  return [
    pen.engrave(arch, { angle: 30, spacing: 1.8, color: pen.palette.ink, width: 0.5, outline: 1.3 }),
    pen.line(`M${pen.xy(-50, 10)}L${pen.xy(-38, 12)}M${pen.xy(40, 0)}L${pen.xy(50, 4)}M${pen.xy(-20, -36)}L${pen.xy(-4, -38)}`, { color: pen.palette.bg, width: 1 }),
    pen.engrave(dunes, { angle: 0, spacing: 3, width: 0.4, outline: 1.1 }),
  ].join("");
};

/** Comoros: the ylang-ylang, its long petals drooping. */
const comoros: NationalSymbol = (pen) => {
  // The flower hangs: six long petals, twisted and falling from the calyx.
  const centre: Pt = [4, -30];
  const tips: Pt[] = [[-46, 20], [-30, 42], [-8, 52], [16, 50], [36, 40], [50, 16]];
  const petals = tips.map(([x, y], i) => {
    const bend: Pt = [centre[0] + (x - centre[0]) * 0.55 + (i % 2 === 0 ? 5 : -5), centre[1] + (y - centre[1]) * 0.35 - 6];
    const side = 5 - Math.abs(i - 2.5) * 0.6;
    return pen.smooth([centre, [bend[0] + side, bend[1] - side * 0.6], [x, y], [bend[0] - side, bend[1] + side * 0.6]]);
  });
  const stem = pen.smooth([[4, -30], [-2, -48], [-20, -60]], false);
  const leaf = blade(pen, [-8, -52], [-50, -38], 16);
  const vein = `M${pen.xy(-8, -52)}Q${pen.xy(-30, -48)} ${pen.xy(-50, -38)}`;
  return [
    pen.line(stem, { width: 2 }),
    pen.engrave(leaf, { angle: 30, spacing: 1.8, width: 0.45, outline: 1 }),
    pen.line(vein, { width: 0.8 }),
    ...petals.map((d, i) => pen.engrave(d, { angle: 60 + i * 12, spacing: 1.6, width: 0.45, outline: 1.1 })),
    pen.engrave(pen.circle(centre[0], centre[1], 6), { angle: 0, spacing: 1, color: pen.palette.ink, width: 0.4, outline: 1 }),
  ].join("");
};

/** The Democratic Republic of the Congo: the okapi, its legs striped. */
const drCongo: NationalSymbol = (pen) => {
  const body = pen.smooth([[-20, -18], [0, -16], [20, -12], [32, -8], [38, 2], [34, 14], [22, 18], [0, 18], [-18, 16], [-28, 6], [-30, -6]]);
  const neckHead = pen.smooth([[-20, -18], [-28, -28], [-36, -36], [-42, -38], [-48, -32], [-54, -20], [-56, -12], [-50, -10], [-44, -18], [-38, -20], [-30, -6]]);
  const ears = pen.poly([[-38, -36], [-28, -48], [-32, -34]]);
  const leg = (x: number) => limb(pen, [[x, 14, 5.4], [x, 34, 3.6], [x, 54, 3]]);
  const legStripes = [-22, -14, 20, 28].map((x) => Array.from({ length: 4 }, (_, i) => `M${pen.xy(x - 4, 22 + i * 5)}L${pen.xy(x + 4, 23 + i * 5)}`).join("")).join("");
  const rump = Array.from({ length: 5 }, (_, i) => `M${pen.xy(22 + i * 0.6, -6 + i * 4.4)}L${pen.xy(38 - i * 0.8, -3 + i * 4.4)}`).join("");
  return [
    ground(pen, -56, 56, 56),
    pen.engrave(leg(-22) + leg(28), { angle: 0, spacing: 1.1, color: pen.palette.ink, width: 0.5, outline: 1 }),
    pen.engrave(body, { angle: 20, spacing: 1.4, color: pen.palette.ink, width: 0.55, outline: 1.3 }),
    pen.engrave(leg(-14) + leg(20), { angle: 0, spacing: 1.1, color: pen.palette.ink, width: 0.5, outline: 1 }),
    pen.line(legStripes + rump, { color: pen.palette.bg, width: 1.6 }),
    pen.engrave(neckHead, { angle: 20, spacing: 1.4, color: pen.palette.ink, width: 0.55, outline: 1.3 }),
    pen.engrave(ears, { angle: 0, spacing: 1.2, width: 0.4, outline: 1 }),
    pen.line(`M${pen.xy(-42, -38)}L${pen.xy(-42, -45)}`, { width: 1.6 }),
    pen.solid(pen.circle(-45, -28, 1.3), pen.palette.bg),
  ].join("");
};

/** Côte d'Ivoire: a cocoa pod, opened on its beans. */
const coteDivoire: NationalSymbol = (pen) => {
  const pod = pen.smooth([[-8, -54], [10, -44], [20, -20], [22, 10], [14, 36], [0, 48], [-14, 36], [-22, 10], [-20, -20], [-10, -44]]);
  const ribs = [-14, -7, 0, 7, 14].map((x) => pen.smooth([[x * 0.3 - 4, -50], [x * 1.1, -10], [x * 0.9, 20], [x * 0.3, 44]], false)).join("");
  const half = pen.smooth([[26, 20], [44, 12], [58, 22], [54, 42], [36, 50], [24, 40]]);
  const beans = Array.from({ length: 6 }, (_, i) => pen.smooth([[32 + (i % 3) * 7, 24 + Math.floor(i / 3) * 10], [35 + (i % 3) * 7, 21 + Math.floor(i / 3) * 10], [38 + (i % 3) * 7, 24 + Math.floor(i / 3) * 10], [35 + (i % 3) * 7, 27 + Math.floor(i / 3) * 10]])).join("");
  const leaf = blade(pen, [-10, -52], [-46, -40], 14);
  return [
    pen.engrave(leaf, { angle: 30, spacing: 1.8, width: 0.45, outline: 1 }),
    pen.engrave(pod, { angle: 70, spacing: 2, width: 0.45, outline: 1.3 }),
    pen.line(ribs, { width: 0.9 }),
    pen.engrave(half, { angle: 20, spacing: 1.6, color: pen.palette.ink, width: 0.45, outline: 1.1 }),
    pen.solid(beans, pen.palette.bg),
    pen.line(beans, { width: 0.8 }),
  ].join("");
};

/** Djibouti: the limestone chimneys of Lake Abbe, steaming. */
const djibouti: NationalSymbol = (pen) => {
  const chimney = (x: number, height: number, width: number) =>
    pen.engrave(pen.smooth([[x - width, 46], [x - width * 0.7, 46 - height * 0.4], [x - width * 0.45, 46 - height * 0.8], [x - 2, 46 - height], [x + 3, 46 - height * 0.95], [x + width * 0.4, 46 - height * 0.7], [x + width * 0.8, 46 - height * 0.3], [x + width, 46]]), { angle: 80, spacing: 1.8, width: 0.45, outline: 1.1 });
  const steam = [[-18, -44], [16, -32]].map(([x, y]) => pen.smooth([[x, y], [x - 4, y - 8], [x + 2, y - 16], [x - 3, y - 24]], false)).join("");
  return [
    chimney(-40, 44, 12), chimney(-18, 66, 14), chimney(16, 54, 14), chimney(42, 36, 11),
    pen.line(steam, { color: pen.palette.accent, width: 1.2 }),
    pen.engrave(pen.poly([[-64, 46], [64, 46], [64, 56], [-64, 56]]), { angle: 0, spacing: 3, width: 0.4, outline: 1 }),
  ].join("");
};

/** Ethiopia: the jebena, the clay pot of the coffee ceremony, and a cup. */
const ethiopia: NationalSymbol = (pen) => {
  const pot = pen.smooth([[-8, -20], [-28, -6], [-34, 16], [-26, 38], [-8, 48], [8, 48], [26, 38], [34, 16], [28, -6], [8, -20]]);
  const neck = pen.poly([[-7, -20], [7, -20], [5, -52], [-5, -52]]);
  const lip = pen.smooth([[-8, -52], [0, -56], [8, -52], [0, -49]]);
  const spout = limb(pen, [[26, 4, 6], [40, -10, 4], [48, -24, 3]]);
  const handle = pen.smooth([[-5, -44], [-22, -44], [-30, -30], [-26, -10]], false);
  const cup = pen.smooth([[40, 34], [42, 46], [52, 48], [56, 34]]);
  const beans = [[44, 54], [50, 55], [38, 56]].map(([x, y]) => pen.smooth([[x - 2.4, y], [x, y - 1.6], [x + 2.4, y], [x, y + 1.6]])).join("");
  return [
    pen.line(handle, { width: 2.8 }),
    pen.engrave(spout, { angle: 40, spacing: 1.4, width: 0.45, outline: 1 }),
    pen.engrave(pot, { angle: 70, spacing: 1.6, color: pen.palette.ink, width: 0.5, outline: 1.3 }),
    pen.engrave(neck, { angle: 90, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1.1 }),
    pen.engrave(lip, { angle: 0, spacing: 1, width: 0.4, outline: 1 }),
    pen.line(`M${pen.xy(-30, 16)}Q${pen.xy(0, 24)} ${pen.xy(30, 16)}`, { color: pen.palette.accent, width: 1.2 }),
    pen.engrave(cup, { angle: 0, spacing: 1.4, width: 0.45, outline: 1 }),
    pen.solid(beans),
  ].join("");
};

/** The Gambia: the kora, its calabash and its many strings. */
const gambia: NationalSymbol = (pen) => {
  const calabash = pen.circle(0, 26, 28);
  const hide = pen.smooth([[-24, 12], [0, 6], [24, 12], [0, 18]]);
  const neck = limb(pen, [[0, 52, 4], [0, -10, 3.4], [2, -66, 2.8]]);
  const strings = Array.from({ length: 9 }, (_, i) => `M${pen.xy(-8 + i * 2, 14)}L${pen.xy(-4 + i * 1.2, -58 + i * 2)}`).join("");
  const bridge = pen.poly([[-10, 16], [10, 16], [8, 6], [-8, 6]]);
  const handles = limb(pen, [[-22, -2, 3], [-18, -24, 2.6]]) + limb(pen, [[22, -2, 3], [18, -24, 2.6]]);
  return [
    pen.engrave(calabash, { angle: 60, spacing: 1.8, width: 0.45, outline: 1.3 }),
    pen.engrave(hide, { angle: 0, spacing: 3, width: 0.3, outline: 1 }),
    pen.engrave(handles, { angle: 90, spacing: 1, color: pen.palette.ink, width: 0.4, outline: 0.9 }),
    pen.engrave(neck, { angle: 90, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.line(strings, { color: pen.palette.accent, width: 0.7 }),
    pen.engrave(bridge, { angle: 90, spacing: 1, width: 0.4, outline: 0.9 }),
  ].join("");
};

/** Ghana: kente cloth, woven in strips of block and stripe. */
const ghana: NationalSymbol = (pen) => {
  const cloth = pen.smooth([[-48, -40], [0, -46], [48, -40], [52, 0], [46, 44], [0, 50], [-46, 44], [-52, 0]]);
  const strips = [-36, -18, 0, 18, 36].map((x, i) => {
    const blocks = Array.from({ length: 6 }, (_, j) => {
      const y = -40 + j * 15;
      return (i + j) % 2 === 0 ? pen.poly([[x - 8, y], [x + 8, y], [x + 8, y + 10], [x - 8, y + 10]]) : "";
    }).join("");
    return blocks;
  }).join("");
  const seams = [-27, -9, 9, 27].map((x) => `M${pen.xy(x, -44)}L${pen.xy(x, 48)}`).join("");
  const bands = [-30, -15, 0, 15, 30].map((y) => `M${pen.xy(-50, y)}L${pen.xy(50, y)}`).join("");
  return [
    pen.engrave(cloth, { angle: 90, spacing: 2.2, width: 0.45, outline: 1.3 }),
    pen.engrave(strips, { angle: 45, spacing: 1.2, color: pen.palette.ink, width: 0.5, outline: 0.8 }),
    pen.line(seams, { width: 1 }),
    pen.line(bands, { color: pen.palette.accent, width: 0.9 }),
  ].join("");
};

/** Mauritania: the Eye of the Sahara, its rings seen from the sky. */
const mauritania: NationalSymbol = (pen) => {
  const rings = [58, 46, 34, 22, 10].map((r, i) => {
    const points = Array.from({ length: 48 }, (_, j): [number, number] => {
      const a = (2 * Math.PI * j) / 48;
      const wobble = 1 + 0.05 * Math.sin(5 * a + i) + 0.03 * Math.cos(9 * a);
      return [r * wobble * Math.cos(a), 2 + r * 0.92 * wobble * Math.sin(a)];
    });
    return pen.smooth(points);
  });
  return [
    ...rings.map((d, i) => pen.engrave(d, { angle: i * 35, spacing: i % 2 === 0 ? 2.8 : 1.6, color: i % 2 === 0 ? pen.palette.accent : pen.palette.ink, width: 0.45, outline: 1 })),
  ].join("");
};

/** Mauritius: the dodo. */
const mauritius: NationalSymbol = (pen) => {
  const body = pen.smooth([[-20, -18], [-2, -22], [20, -14], [34, 4], [34, 26], [20, 40], [-4, 42], [-20, 32], [-26, 12], [-26, -4]]);
  const head = pen.smooth([[-20, -18], [-24, -34], [-32, -40], [-44, -36], [-48, -26], [-38, -24], [-28, -14]]);
  const beak = pen.smooth([[-44, -36], [-58, -32], [-62, -24], [-56, -22], [-50, -28], [-44, -26]]);
  const tail = pen.smooth([[32, 4], [42, -6], [46, 4], [40, 10], [48, 14], [36, 18]], false);
  const legs = limb(pen, [[-6, 40, 5], [-8, 54, 4]]) + limb(pen, [[10, 40, 5], [12, 54, 4]]);
  const wing = pen.smooth([[0, 0], [16, -2], [24, 12], [12, 22], [2, 14]]);
  return [
    ground(pen, -50, 50, 56),
    pen.engrave(legs, { angle: 0, spacing: 1.4, color: pen.palette.accent, width: 0.5, outline: 1 }),
    pen.line(tail, { width: 1.6 }),
    pen.engrave(body, { angle: 60, spacing: 2.2, width: 0.45, outline: 1.3 }),
    pen.engrave(wing, { angle: -30, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.engrave(head, { angle: 60, spacing: 2.2, width: 0.45, outline: 1.3 }),
    pen.engrave(beak, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1.1 }),
    pen.solid(pen.circle(-36, -30, 1.6)),
  ].join("");
};

/** Namibia: the dead camel thorns of Deadvlei, before the red dunes. */
const namibia: NationalSymbol = (pen) => {
  const dunes = pen.smooth([[-64, 20], [-40, -30], [-20, -10], [10, -46], [40, -8], [64, 10], [64, 34], [-64, 34]]);
  const shadow = pen.poly([[10, -46], [40, -8], [64, 10], [64, 34], [16, 34]]);
  const pan = pen.poly([[-64, 34], [64, 34], [64, 54], [-64, 54]]);
  const tree = (x: number, scale: number) => {
    const s = (v: number) => v * scale;
    const branches = [
      [[x, 54, s(4)], [x + s(1), 40, s(3)], [x - s(4), 26, s(2)], [x - s(14), 16, s(1)]],
      [[x + s(1), 40, s(2.4)], [x + s(8), 28, s(1.8)], [x + s(18), 22, s(1)]],
      [[x - s(4), 26, s(1.8)], [x - s(2), 14, s(1)]],
      [[x + s(8), 28, s(1.4)], [x + s(6), 18, s(0.8)]],
    ] as (readonly [number, number, number])[][];
    return pen.solid(branches.map((b) => limb(pen, b)).join(""), pen.palette.ink);
  };
  return [
    pen.engrave(dunes, { angle: 20, spacing: 2.6, width: 0.45, outline: 1.1 }),
    pen.engrave(shadow, { angle: -50, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 0 }),
    pen.engrave(pan, { angle: 0, spacing: 6, width: 0.3, outline: 1 }),
    tree(-24, 1.1),
    tree(28, 0.8),
  ].join("");
};

/** Rwanda: a mountain gorilla, face to face. */
const rwanda: NationalSymbol = (pen) => {
  // Face to face: the crested head and heavy shoulders ruled as fur, and the bare face cut
  // as a woodcut is, its brow, eyes, broad nose and mouth taken out in the ground colour.
  const head = pen.smooth([[0, -66], [12, -60], [24, -44], [32, -22], [34, 0], [28, 18], [14, 30], [0, 34], [-14, 30], [-28, 18], [-34, 0], [-32, -22], [-24, -44], [-12, -60]]);
  const shoulders = pen.smooth([[-34, 10], [-58, 30], [-62, 58], [62, 58], [58, 30], [34, 10], [14, 34], [-14, 34]]);
  const face = pen.smooth([[-20, -18], [-10, -24], [0, -22], [10, -24], [20, -18], [22, 0], [18, 16], [8, 26], [0, 28], [-8, 26], [-18, 16], [-22, 0]]);
  const cut = [
    `M${pen.xy(-19, -13)}Q${pen.xy(-10, -22)} ${pen.xy(0, -15)}Q${pen.xy(10, -22)} ${pen.xy(19, -13)}`,
    `M${pen.xy(-3, -6)}L${pen.xy(-4, 2)}M${pen.xy(3, -6)}L${pen.xy(4, 2)}`,
    pen.smooth([[-4, 2], [-11, 6], [-10, 11], [-4, 11]], false),
    pen.smooth([[4, 2], [11, 6], [10, 11], [4, 11]], false),
    `M${pen.xy(-12, 20)}Q${pen.xy(0, 18.5)} ${pen.xy(12, 20)}`,
  ].join("");
  return [
    pen.engrave(shoulders, { angle: 60, spacing: 1.4, color: pen.palette.ink, width: 0.55, outline: 1.2 }),
    pen.engrave(head, { angle: 70, spacing: 1.4, color: pen.palette.ink, width: 0.5, outline: 1.3 }),
    pen.solid(face),
    pen.line(cut, { color: pen.palette.bg, width: 1.3 }),
    pen.solid(pen.circle(-9, -8, 2.6) + pen.circle(9, -8, 2.6), pen.palette.bg),
    pen.solid(pen.circle(-9, -8, 1.2) + pen.circle(9, -8, 1.2)),
    pen.solid(pen.circle(-5.5, 8, 2) + pen.circle(5.5, 8, 2), pen.palette.bg),
  ].join("");
};

/** Senegal: a painted pirogue on the water, its pennant flying. */
const senegal: NationalSymbol = (pen) => {
  const hull = pen.smooth([[-58, 2], [-44, 26], [-20, 34], [20, 34], [44, 26], [58, 2], [44, 16], [0, 20], [-44, 16]]);
  const bands = [22, 28].map((y) => `M${pen.xy(-44, y - 2)}Q${pen.xy(0, y + 8)} ${pen.xy(44, y - 2)}`).join("");
  const motifs = Array.from({ length: 7 }, (_, i) => pen.poly([[-30 + i * 10, 22], [-26 + i * 10, 26], [-30 + i * 10, 30], [-34 + i * 10, 26]])).join("");
  const mast = `M${pen.xy(-4, 18)}L${pen.xy(-8, -44)}`;
  const flag = pen.poly([[-8, -44], [14, -38], [-7, -30]]);
  return [
    waves(pen, [40, 47, 54]),
    pen.line(mast, { width: 1.6 }),
    pen.engrave(flag, { angle: 0, spacing: 1.2, color: pen.palette.accent, width: 0.45, outline: 0.9 }),
    pen.engrave(hull, { angle: 0, spacing: 2.6, width: 0.4, outline: 1.3 }),
    pen.line(bands, { color: pen.palette.accent, width: 1.3 }),
    pen.solid(motifs, pen.palette.ink),
    pen.line(`M${pen.xy(-56, 0)}L${pen.xy(-62, -8)}M${pen.xy(56, 0)}L${pen.xy(62, -8)}`, { width: 2 }),
  ].join("");
};

/** Seychelles: the coco de mer, the double coconut, under its palm. */
const seychelles: NationalSymbol = (pen) => {
  // The palm itself, tall on a straight trunk under its fan leaves, the double nuts hanging.
  const pivot: Pt = [2, -34];
  const fan = (from: number, to: number, r: number) => {
    const steps = 12;
    const edge = Array.from({ length: steps + 1 }, (_, i): [number, number] => {
      const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
      const reach = r * (i % 2 === 0 ? 1 : 0.9);
      return [pivot[0] + reach * Math.cos(a), pivot[1] + reach * Math.sin(a)];
    });
    const ribs = edge.filter((_, i) => i % 2 === 0).map(([x, y]) => `M${pen.xy(pivot[0], pivot[1])}L${pen.xy(x, y)}`).join("");
    return pen.engrave(pen.poly([pivot, ...edge]), { angle: (from + to) / 2, spacing: 2.2, width: 0.4, outline: 1 }) + pen.line(ribs, { color: pen.palette.accent, width: 0.7 });
  };
  const trunk = limb(pen, [[2, 58, 5], [0, 20, 4.4], [4, -14, 3.8], [2, -34, 3.4]]);
  const rings = Array.from({ length: 11 }, (_, i) => {
    const y = 54 - i * 8;
    return `M${pen.xy(-3, y)}L${pen.xy(6, y - 1)}`;
  }).join("");
  const nut = (x: number, y: number) => pen.smooth([[x, y - 5], [x + 5, y - 7], [x + 8, y - 1], [x + 5, y + 6], [x, y + 8], [x - 5, y + 6], [x - 8, y - 1], [x - 5, y - 7]]);
  return [
    ground(pen, -46, 46, 58),
    fan(135, 200, 34),
    fan(340, 405, 34),
    pen.engrave(trunk, { angle: 0, spacing: 1.3, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.line(rings, { color: pen.palette.bg, width: 0.8 }),
    fan(200, 262, 36),
    fan(278, 340, 36),
    pen.line(`M${pen.xy(-4, -32)}L${pen.xy(-12, -20)}M${pen.xy(8, -32)}L${pen.xy(16, -18)}`, { width: 1.2 }),
    pen.engrave(nut(-12, -14) + nut(17, -12), { angle: 45, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.line(`M${pen.xy(-12, -19)}L${pen.xy(-12, -7)}M${pen.xy(17, -17)}L${pen.xy(17, -5)}`, { color: pen.palette.bg, width: 0.8 }),
  ].join("");
};

/** Tanzania: Kilimanjaro, flat-crowned with snow, an acacia before it. */
const tanzania: NationalSymbol = (pen) => {
  const mountain = pen.smooth([[-66, 44], [-48, 20], [-30, -6], [-16, -26], [16, -28], [34, -8], [52, 18], [66, 44]], false) + "Z";
  const snow = pen.poly([[-16, -26], [16, -28], [24, -18], [16, -20], [8, -14], [0, -20], [-8, -14], [-14, -20], [-22, -16]]);
  return [
    pen.engrave(mountain, { angle: 60, spacing: 2.2, width: 0.45, outline: 1.2 }),
    pen.solid(snow, pen.palette.bg),
    pen.line(snow, { width: 1 }),
    acacia(pen, 30, 52, 40, 22),
    ground(pen, -64, 64, 52),
  ].join("");
};

/** Zambia: Victoria Falls, the river falling into its gorge in spray. */
const zambia: NationalSymbol = (pen) => {
  // The river pours over the lip between dark rock, falls in a curtain into the gorge and
  // throws up its spray, with the rainbow standing in it.
  const rockLeft = pen.poly([[-60, -26], [-44, -34], [-30, -30], [-22, -34], [-20, -10], [-24, 14], [-20, 34], [-58, 34], [-64, 10]]);
  const rockRight = pen.poly([[22, -34], [32, -30], [46, -36], [60, -26], [64, 8], [58, 34], [22, 34], [18, 12], [22, -12]]);
  const river = pen.poly([[-22, -34], [22, -34], [34, -52], [-34, -52]]);
  const ripples = [-48, -43, -38].map((y) => {
    const half = 22 + ((-34 - y) / 18) * 12;
    return `M${pen.xy(-half + 4, y)}Q${pen.xy(0, y + 2)} ${pen.xy(half - 4, y)}`;
  }).join("");
  const falls = Array.from({ length: 12 }, (_, i) => {
    const x = -19 + i * 3.4;
    return `M${pen.xy(x, -33)}C${pen.xy(x, -26)} ${pen.xy(x + 0.4, 10)} ${pen.xy(x + 0.6, 18 + (i % 3) * 2)}`;
  }).join("");
  const cloud = (cx: number, cy: number, rx: number, ry: number, bumps: number) =>
    pen.smooth(Array.from({ length: bumps * 4 }, (_, i): [number, number] => {
      const a = (2 * Math.PI * i) / (bumps * 4);
      const swell = 1 + 0.16 * Math.abs(Math.sin((bumps * a) / 2));
      return [cx + rx * swell * Math.cos(a), cy + ry * swell * Math.sin(a)];
    }));
  const mist = cloud(0, 32, 44, 15, 11);
  const bow = (r: number) => `M${pen.xy(-r, 36)}A${Math.round(r * pen.k * 100) / 100} ${Math.round(r * pen.k * 100) / 100} 0 0 1 ${pen.xy(r, 36)}`;
  return [
    pen.engrave(river, { angle: 0, spacing: 3, width: 0.35, outline: 1 }),
    pen.line(ripples, { color: pen.palette.accent, width: 0.9 }),
    pen.engrave(rockLeft + rockRight, { angle: 30, spacing: 1.3, color: pen.palette.ink, width: 0.45, outline: 1.1 }),
    pen.engrave(pen.poly([[-21, -34], [21, -34], [21, 24], [-21, 24]]), { angle: 90, spacing: 5, width: 0.3, outline: 0 }),
    pen.line(falls, { color: pen.palette.accent, width: 1 }),
    pen.line(`M${pen.xy(-22, -34)}L${pen.xy(22, -34)}`, { width: 1.4 }),
    pen.line(bow(46) + bow(42), { color: pen.palette.accent, width: 1.2, opacity: 0.9 }),
    pen.engrave(mist, { angle: 0, spacing: 5, width: 0.3, outline: 1 }),
  ].join("");
};

/** Zimbabwe: the conical tower of Great Zimbabwe, within its wall. */
const zimbabwe: NationalSymbol = (pen) => {
  const tower = pen.smooth([[-18, 50], [-16, 10], [-12, -24], [-8, -40], [8, -40], [12, -24], [16, 10], [18, 50]], false) + "Z";
  const courses = Array.from({ length: 14 }, (_, i) => {
    const y = 46 - i * 6.4;
    const half = 18 - (i * 10) / 14;
    return `M${pen.xy(-half, y)}L${pen.xy(half, y)}`;
  }).join("");
  const wall = pen.poly([[-64, 50], [-24, 50], [-24, 14], [-64, 20]]) + pen.poly([[24, 50], [64, 50], [64, 20], [24, 14]]);
  const chevrons = [-58, -46, -34, 30, 42, 54].map((x) => `M${pen.xy(x, 22)}L${pen.xy(x + 3, 18)}L${pen.xy(x + 6, 22)}`).join("");
  return [
    pen.engrave(wall, { angle: 0, spacing: 2.4, width: 0.45, outline: 1.1 }),
    pen.line(chevrons, { width: 1 }),
    pen.engrave(tower, { angle: 90, spacing: 5, width: 0.3, outline: 1.3 }),
    pen.line(courses, { color: pen.palette.accent, width: 0.8 }),
    ground(pen, -64, 64, 52),
  ].join("");
};

/** Kenya: a giraffe browsing an acacia. */
const kenya: NationalSymbol = (pen) => {
  const body = pen.smooth([[-4, 0], [18, -4], [30, 2], [32, 14], [20, 20], [0, 20], [-8, 12]]);
  const neck = pen.poly(limbPoints([[-2, 6, 10], [-12, -20, 7], [-20, -44, 5]]).map(([x, y]) => [x, y]));
  const head = pen.smooth([[-20, -44], [-26, -50], [-36, -48], [-40, -44], [-32, -40], [-22, -38]]);
  const legs = [[-2, 1], [6, 0], [22, 1], [28, 0]].map(([x]) => limb(pen, [[x, 16, 3.6], [x, 36, 2.6], [x, 54, 2.4]])).join("");
  const patches = Array.from({ length: 10 }, (_, i) => pen.circle(2 + (i % 5) * 6, 6 + Math.floor(i / 5) * 8, 2.2)).join("") + [-6, -11, -16].map((y, i) => pen.circle(-9 - i * 2.8, y * 2 + 8, 2)).join("");
  const horns = `M${pen.xy(-24, -50)}L${pen.xy(-23, -56)}M${pen.xy(-20, -48)}L${pen.xy(-18, -54)}`;
  return [
    acacia(pen, -44, 54, 70, 26),
    pen.engrave(legs, { angle: 0, spacing: 3, width: 0.3, outline: 1 }),
    pen.engrave(body, { angle: 0, spacing: 4, width: 0.3, outline: 1.2 }),
    pen.engrave(neck, { angle: 0, spacing: 4, width: 0.3, outline: 1.2 }),
    pen.engrave(head, { angle: 0, spacing: 4, width: 0.3, outline: 1.1 }),
    pen.solid(patches, pen.palette.accent),
    pen.line(horns + `M${pen.xy(30, 4)}Q${pen.xy(38, 12)} ${pen.xy(36, 24)}`, { width: 1.4 }),
    pen.solid(pen.circle(-32, -46, 1.2)),
    ground(pen, -60, 56, 56),
  ].join("");
};

/** Madagascar: a ring-tailed lemur, its tail raised. */
const madagascar: NationalSymbol = (pen) => {
  // Sitting up on a branch and looking out: the pale face, the dark rings round its eyes,
  // the banded tail raised behind.
  const body = pen.smooth([[-14, -12], [4, -14], [18, -2], [24, 16], [20, 34], [8, 42], [-8, 42], [-20, 32], [-24, 12], [-22, -2]]);
  const head = pen.smooth([[-8, -50], [4, -47], [9, -38], [4, -28], [-3, -18], [-8, -10], [-13, -18], [-20, -28], [-25, -38], [-20, -47]]);
  const ears = pen.smooth([[-20, -44], [-30, -50], [-32, -58], [-22, -54], [-16, -48]]) + pen.smooth([[4, -44], [14, -50], [16, -58], [6, -54], [0, -48]]);
  const snout = pen.poly([[-12, -22], [-4, -22], [-8, -10]]);
  const tail = quadPoints([20, 38], [70, 16], [36, -62], 18);
  const widths = tail.map((_, i) => 4 - (i / tail.length) * 1.8);
  const normals = tail.map(([x, y], i) => {
    const [nx0, ny0] = tail[Math.min(i + 1, tail.length - 1)] ?? [x, y];
    const [px, py] = tail[Math.max(i - 1, 0)] ?? [x, y];
    const [dx, dy] = [nx0 - px, ny0 - py];
    const length = Math.hypot(dx, dy) || 1;
    return [-dy / length, dx / length] as const;
  });
  const side = (sign: number) => tail.map(([x, y], i): [number, number] => [x + sign * (normals[i]?.[0] ?? 0) * (widths[i] ?? 3), y + sign * (normals[i]?.[1] ?? 0) * (widths[i] ?? 3)]);
  const [left, right] = [side(1), side(-1)];
  const outline = pen.poly([...left, ...[...right].reverse()]);
  const bands = tail.slice(0, -1).map((_, i) => (i % 2 === 0 ? pen.poly([left[i] ?? [0, 0], left[i + 1] ?? [0, 0], right[i + 1] ?? [0, 0], right[i] ?? [0, 0]]) : "")).join("");
  const arms = pen.smooth([[-18, -4], [-22, 16], [-20, 34], [-18, 42]], false) + pen.smooth([[10, -4], [4, 16], [-2, 34], [-4, 42]], false);
  const branch = limb(pen, [[-64, 50, 5], [0, 44, 4.4], [64, 50, 4]]);
  return [
    pen.engrave(branch, { angle: 0, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.engrave(outline, { angle: 0, spacing: 6, width: 0.3, outline: 1 }),
    pen.solid(bands, pen.palette.ink),
    pen.engrave(body, { angle: 60, spacing: 2.2, width: 0.45, outline: 1.3 }),
    pen.line(arms, { width: 2.6 }),
    pen.engrave(ears, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.4, outline: 0.9 }),
    pen.engrave(head, { angle: 90, spacing: 3.2, width: 0.3, outline: 1.2 }),
    pen.solid(pen.smooth([[-19, -36], [-12, -35], [-9, -30], [-12, -25], [-18, -28]]) + pen.smooth([[3, -36], [-4, -35], [-7, -30], [-4, -25], [2, -28]])),
    pen.solid(pen.circle(-13.5, -30.5, 2.2) + pen.circle(-2.5, -30.5, 2.2), pen.palette.accent),
    pen.solid(pen.circle(-13.5, -30.5, 1) + pen.circle(-2.5, -30.5, 1)),
    pen.solid(snout),
  ].join("");
};

/** Mali: the granaries of the Dogon at Bandiagara, under the cliff. */
const mali: NationalSymbol = (pen) => {
  const cliff = pen.poly([[-62, 34], [-62, -18], [-50, -28], [-36, -32], [-22, -44], [0, -46], [20, -48], [36, -40], [52, -34], [62, -20], [62, 34]]);
  const strata = [-26, -8, 10].map((y, i) => pen.smooth([[-58, y + 2], [-30, y - 2], [0, y + (i % 2 === 0 ? 2 : -2)], [30, y - 1], [58, y + 2]], false)).join("");
  const granary = (x: number, base: number, height: number, width: number) => {
    const half = width / 2;
    const walls = pen.poly([[x - half, base], [x + half, base], [x + half - 1, base - height], [x - half + 1, base - height]]);
    const roof = pen.poly([[x - half - 3, base - height], [x + half + 3, base - height], [x, base - height - width * 0.9]]);
    const door = pen.poly([[x - 2, base - height * 0.55], [x + 2, base - height * 0.55], [x + 2, base - height * 0.3], [x - 2, base - height * 0.3]]);
    return [pen.engrave(walls, { angle: 90, spacing: 2, width: 0.45, outline: 1.1 }), pen.engrave(roof, { angle: 70, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1 }), pen.solid(door)].join("");
  };
  return [
    pen.engrave(cliff, { angle: 20, spacing: 3, width: 0.4, outline: 1.1 }),
    pen.line(strata, { width: 0.9, opacity: 0.8 }),
    granary(-44, 40, 24, 16), granary(-18, 34, 30, 18), granary(8, 42, 22, 16), granary(32, 36, 28, 18), granary(52, 44, 18, 12),
    ground(pen, -64, 64, 46),
  ].join("");
};

export const AFRICA_SYMBOLS: Readonly<Record<string, NationalSymbol>> = {
  ao: angola,
  bj: benin,
  bw: botswana,
  bi: burundi,
  td: chad,
  km: comoros,
  cd: drCongo,
  ci: coteDivoire,
  dj: djibouti,
  et: ethiopia,
  gm: gambia,
  gh: ghana,
  mr: mauritania,
  mu: mauritius,
  na: namibia,
  rw: rwanda,
  sn: senegal,
  sc: seychelles,
  tz: tanzania,
  zm: zambia,
  zw: zimbabwe,
  ke: kenya,
  mg: madagascar,
  ml: mali,
};
