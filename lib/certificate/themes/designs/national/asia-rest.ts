import { ground, quadPoints, type NationalSymbol, type Pen } from "@/lib/certificate/themes/designs/national/kit";
import { limbPoints } from "@/lib/certificate/themes/engrave";

// The rest of Asia's symbols,
// with Israel's hoopoe, the owner's choice. North Korea keeps the star, as
// any symbol would read as the state's. Where a flag or arms carries the first thing that
// comes to mind, something else of the country's is drawn: Angkor, Everest, the Akhal-Teke,
// the windhorse. The Merlion and the Petronas Towers are trademarks, so Singapore has its
// orchid and Malaysia its moon kite.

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

/** A body drawn along a spine: its outline, and its two edges for the bands across it. */
function ribbon(spine: readonly Pt[], widths: readonly number[]) {
  const normals = spine.map((_, i) => {
    const [ax, ay] = spine[Math.max(i - 1, 0)];
    const [bx, by] = spine[Math.min(i + 1, spine.length - 1)];
    const length = Math.hypot(bx - ax, by - ay) || 1;
    return [-(by - ay) / length, (bx - ax) / length] as const;
  });
  const side = (sign: number) => spine.map(([x, y], i): [number, number] => [x + sign * normals[i][0] * widths[i], y + sign * normals[i][1] * widths[i]]);
  const [left, right] = [side(1), side(-1)];
  return { left, right, outline: [...left, ...[...right].reverse()] };
}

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

/** Afghanistan: the lakes of Band-e Amir, held in terraces of white travertine under the cliffs. */
const afghanistan: NationalSymbol = (pen) => {
  // Seen across the water: the cliffs, the upper lake, its white dam of travertine with the
  // water running over it, and the lake below.
  const span = (y: number) => Math.sqrt(Math.max(0, 66 ** 2 - y ** 2));
  const band = (y1: number, y2: number) => pen.poly([[-span(y1), y1], [span(y1), y1], [span(y2), y2], [-span(y2), y2]]);
  const cliffs = pen.poly([[-span(-2), -2], [-58, -24], [-48, -40], [-34, -34], [-20, -50], [0, -44], [18, -56], [36, -42], [52, -44], [60, -24], [span(-2), -2]]);
  const strata = [-36, -20, 2, 24, 44].map((x, i) => `M${pen.xy(x, -40 + (i % 2) * 6)}L${pen.xy(x + 2, -4)}`).join("");
  const dam = (y: number) => {
    const half = span(y + 6);
    const drips = Array.from({ length: Math.floor((2 * half) / 5) }, (_, i) => {
      const x = -half + 3 + i * 5;
      return `M${pen.xy(x, y + 1)}L${pen.xy(x, y + 5 + (i % 3))}`;
    }).join("");
    return { shape: band(y, y + 6), drips };
  };
  const [upperDam, lowerDam] = [dam(16), dam(36)];
  const reflections = [-40, -22, 0, 20, 38].map((x, i) => `M${pen.xy(x, 1)}L${pen.xy(x + 1, 6 + (i % 2) * 5)}`).join("");
  const glints = `M${pen.xy(-26, 10)}L${pen.xy(-8, 10)}M${pen.xy(8, 12)}L${pen.xy(28, 12)}M${pen.xy(-16, 30)}L${pen.xy(10, 30)}M${pen.xy(-8, 50)}L${pen.xy(14, 50)}`;
  return [
    pen.engrave(cliffs, { angle: 20, spacing: 2.6, width: 0.4, outline: 1.1 }),
    pen.line(strata, { width: 0.8, opacity: 0.8 }),
    pen.engrave(band(-2, 16) + band(22, 36) + band(42, 56), { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.5, outline: 0 }),
    pen.line(reflections, { color: pen.palette.accent, width: 1.2, opacity: 0.8 }),
    pen.solid(upperDam.shape + lowerDam.shape, pen.palette.bg),
    pen.line(upperDam.drips + lowerDam.drips, { color: pen.palette.accent, width: 0.9 }),
    pen.line(`M${pen.xy(-span(16), 16)}L${pen.xy(span(16), 16)}M${pen.xy(-span(36), 36)}L${pen.xy(span(36), 36)}`, { width: 1.4 }),
    pen.line(glints, { color: pen.palette.bg, width: 1 }),
  ].join("");
};

/** Bangladesh: the Royal Bengal tiger of the Sundarbans, on the prowl. */
const bangladesh: NationalSymbol = (pen) => {
  const body = pen.smooth([[-30, -16], [-10, -20], [14, -18], [32, -14], [42, -4], [40, 12], [30, 18], [4, 18], [-18, 16], [-30, 8], [-36, -4]]);
  const head = pen.smooth([[-28, -18], [-34, -26], [-44, -28], [-54, -24], [-60, -14], [-62, -4], [-58, 4], [-48, 8], [-38, 6], [-30, 2]]);
  const ears = pen.smooth([[-36, -25], [-37, -32], [-31, -30], [-31, -25]]) + pen.smooth([[-45, -27], [-47, -34], [-41, -33], [-40, -27]]);
  const leg = (x: number, forward: number) => limb(pen, [[x, 8, 11], [x + forward * 0.5, 32, 8], [x + forward, 50, 7]]);
  const paw = (x: number) => pen.smooth([[x - 6, 50], [x + 5, 48], [x + 6, 55], [x - 7, 55]]);
  const tail = limb(pen, [[40, -4, 5.4], [48, 10, 4.6], [50, 28, 4], [56, 40, 3.6]]);
  const stripes = [-24, -15, -6, 3, 12, 21, 30].map((x, i) => blade(pen, [x - 1, -20 + (i % 2) * 2], [x + 3, 4 - (i % 3) * 3], 3.6)).join("");
  const legStripes = [[-24, 28], [-24, 36], [30, 26], [30, 34]].map(([x, y]) => blade(pen, [x - 5, y], [x + 5, y + 1], 2.6)).join("");
  const tailBands = [[46, 6], [50, 18], [52, 30]].map(([x, y]) => blade(pen, [x - 3.6, y - 1], [x + 3.6, y + 1], 2.4)).join("");
  const face = [[-46, -24, -44, -18], [-50, -24, -50, -18], [-40, -22, -40, -16]].map(([x1, y1, x2, y2]) => `M${pen.xy(x1, y1)}L${pen.xy(x2, y2)}`).join("") + `M${pen.xy(-40, -4)}L${pen.xy(-32, -6)}M${pen.xy(-40, 0)}L${pen.xy(-32, 0)}`;
  return [
    ground(pen, -62, 62, 56),
    pen.engrave(leg(-12, 2) + leg(22, -2), { angle: 70, spacing: 1.8, width: 0.45, outline: 1 }),
    pen.engrave(tail, { angle: 30, spacing: 1.8, width: 0.45, outline: 1 }),
    pen.solid(tailBands),
    pen.engrave(body, { angle: 70, spacing: 1.8, width: 0.45, outline: 1.3 }),
    pen.engrave(leg(-24, -4) + leg(30, 4), { angle: 70, spacing: 1.8, width: 0.45, outline: 1 }),
    pen.solid(stripes + legStripes),
    pen.engrave(paw(-28) + paw(34), { angle: 0, spacing: 1.6, width: 0.4, outline: 1 }),
    pen.engrave(ears, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.4, outline: 0.9 }),
    pen.engrave(head, { angle: 70, spacing: 1.8, width: 0.45, outline: 1.3 }),
    pen.line(face, { width: 1.3 }),
    pen.solid(pen.circle(-52, -14, 1.5)),
    pen.solid(pen.smooth([[-62, -6], [-58, -8], [-58, -3]])),
  ].join("");
};

/** Bhutan: the takin, heavy-shouldered, its great nose and its horns swept back. */
const bhutan: NationalSymbol = (pen) => {
  const peaks = pen.poly([[-62, -6], [-40, -38], [-26, -24], [-8, -46], [12, -26], [30, -40], [52, -18], [62, -6]]);
  const body = pen.smooth([[-24, -24], [-6, -30], [16, -26], [32, -18], [40, -4], [38, 12], [26, 20], [0, 20], [-18, 18], [-28, 8]]);
  const head = pen.smooth([[-22, -26], [-32, -32], [-44, -30], [-54, -20], [-60, -6], [-56, 4], [-46, 6], [-36, 0], [-26, 8]]);
  const horn = limb(pen, [[-30, -30, 6], [-38, -38, 4.6], [-36, -46, 3.2], [-28, -50, 1.8], [-20, -48, 0.4]]);
  const leg = (x: number) => limb(pen, [[x, 14, 9], [x, 36, 7], [x, 52, 6]]);
  const beard = `M${pen.xy(-40, 4)}L${pen.xy(-38, 12)}M${pen.xy(-34, 4)}L${pen.xy(-32, 12)}M${pen.xy(-28, 8)}L${pen.xy(-27, 14)}`;
  return [
    pen.engrave(peaks, { angle: 60, spacing: 3, width: 0.35, outline: 1 }),
    ground(pen, -62, 62, 56),
    pen.engrave(leg(-14) + leg(28), { angle: 90, spacing: 1.2, color: pen.palette.ink, width: 0.5, outline: 1 }),
    pen.engrave(body, { angle: 70, spacing: 1.6, color: pen.palette.ink, width: 0.5, outline: 1.3 }),
    pen.engrave(leg(-22) + leg(20), { angle: 90, spacing: 1.2, color: pen.palette.ink, width: 0.5, outline: 1 }),
    pen.engrave(head, { angle: 70, spacing: 1.6, color: pen.palette.ink, width: 0.5, outline: 1.3 }),
    pen.line(beard, { width: 1.2 }),
    pen.engrave(horn, { angle: 0, spacing: 1.2, width: 0.45, outline: 1 }),
    pen.solid(pen.circle(-42, -20, 1.4), pen.palette.bg),
    pen.solid(pen.circle(-57, -3, 1.4), pen.palette.bg),
  ].join("");
};

/** Brunei: Kampong Ayer, the water village, its houses on stilts along the walkways. */
const brunei: NationalSymbol = (pen) => {
  const house = (x: number, floor: number, width: number) => {
    const half = width / 2;
    const walls = pen.poly([[x - half, floor], [x + half, floor], [x + half, floor - 14], [x - half, floor - 14]]);
    const roof = pen.poly([[x - half - 4, floor - 14], [x + half + 4, floor - 14], [x + half - 2, floor - 24], [x - half + 2, floor - 24]]);
    const gable = pen.poly([[x - 7, floor - 24], [x + 7, floor - 24], [x, floor - 32]]);
    const crossed = `M${pen.xy(x - 3, floor - 36)}L${pen.xy(x + 2, floor - 30)}M${pen.xy(x + 3, floor - 36)}L${pen.xy(x - 2, floor - 30)}`;
    const window = pen.poly([[x - 3, floor - 10], [x + 3, floor - 10], [x + 3, floor - 5], [x - 3, floor - 5]]);
    return [
      pen.engrave(walls, { angle: 90, spacing: 1.8, width: 0.45, outline: 1 }),
      pen.engrave(roof + gable, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1 }),
      pen.line(crossed, { width: 1.1 }),
      pen.solid(window),
    ].join("");
  };
  const posts = Array.from({ length: 22 }, (_, i) => `M${pen.xy(-62 + i * 5.9, 20)}L${pen.xy(-62 + i * 5.9, 38)}`).join("");
  const walk = pen.poly([[-64, 18], [64, 18], [64, 21], [-64, 21]]);
  const boat = pen.smooth([[-4, 46], [6, 52], [40, 52], [50, 44], [40, 48], [6, 48]]);
  const canopy = pen.poly([[10, 47], [36, 47], [34, 40], [12, 40]]);
  return [
    pen.line(posts, { width: 1.2 }),
    pen.engrave(walk, { angle: 90, spacing: 1.4, color: pen.palette.ink, width: 0.4, outline: 0.9 }),
    house(-42, 18, 20), house(-12, 18, 24), house(18, 18, 20), house(46, 18, 18),
    waves(pen, [38, 44, 56]),
    pen.engrave(canopy, { angle: 0, spacing: 1.2, width: 0.4, outline: 0.9 }),
    pen.engrave(boat, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1 }),
  ].join("");
};

/** Cambodia: sugar palms standing over the rice fields. */
const cambodia: NationalSymbol = (pen) => {
  // The sugar palm: a bare straight trunk, and at its top a ball of stiff fan leaves.
  const fanLeaf = (pivot: Pt, direction: number, r: number) => {
    const edge = Array.from({ length: 9 }, (_, i): [number, number] => {
      const a = ((direction - 34 + (68 * i) / 8) * Math.PI) / 180;
      const reach = r * (i % 2 === 0 ? 1 : 0.84);
      return [pivot[0] + reach * Math.cos(a), pivot[1] + reach * Math.sin(a)];
    });
    return pen.poly([pivot, ...edge]);
  };
  const sugarPalm = (x: number, top: number, size: number) => {
    const trunk = limb(pen, [[x, 30, 4.6], [x + 0.8, (30 + top) / 2, 3.8], [x, top + 2, 3.4]]);
    const leaf = (degrees: number, reach: number) => {
      const a = (degrees * Math.PI) / 180;
      return fanLeaf([x + 5 * Math.cos(a), top + 5 * Math.sin(a)], degrees, reach);
    };
    const behind = [-120, -60, 0, 180].map((degrees) => leaf(degrees, size * 0.9)).join("");
    const before = [-150, -90, -30, 30, 150].map((degrees) => leaf(degrees + (degrees > 0 ? 6 : 0), size)).join("");
    const dead = [-8, -3, 3, 8].map((dx) => `M${pen.xy(x + dx * 0.5, top + 5)}L${pen.xy(x + dx, top + 18 + Math.abs(dx) * 0.3)}`).join("");
    return [
      pen.engrave(trunk, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.4, outline: 0.9 }),
      pen.line(dead, { width: 1.6 }),
      pen.engrave(behind, { angle: -45, spacing: 1.2, color: pen.palette.ink, width: 0.4, outline: 0.9 }),
      pen.engrave(before, { angle: 45, spacing: 1.6, width: 0.4, outline: 0.9 }),
    ].join("");
  };
  const fields = pen.poly([[-64, 28], [64, 28], [60, 50], [-60, 50]]);
  const dikes = [
    `M${pen.xy(-64, 28)}L${pen.xy(64, 28)}`,
    pen.smooth([[-62, 36], [0, 34], [62, 37]], false),
    pen.smooth([[-60, 44], [0, 43], [60, 45]], false),
    `M${pen.xy(-20, 28)}L${pen.xy(-30, 50)}M${pen.xy(24, 28)}L${pen.xy(34, 50)}`,
  ].join("");
  const rice = Array.from({ length: 18 }, (_, i) => {
    const x = -54 + (i % 9) * 13 + (i >= 9 ? 6 : 0);
    const y = i >= 9 ? 42 : 34;
    return `M${pen.xy(x - 2, y - 3)}L${pen.xy(x, y)}L${pen.xy(x + 2, y - 3)}`;
  }).join("");
  return [
    pen.engrave(fields, { angle: 0, spacing: 3, width: 0.35, outline: 0 }),
    pen.line(dikes, { width: 1.2 }),
    pen.line(rice, { color: pen.palette.accent, width: 0.9 }),
    sugarPalm(-36, -36, 17), sugarPalm(6, -48, 19), sugarPalm(42, -26, 15),
  ].join("");
};

/** Kazakhstan: the Bayterek, its white trunk opening like branches to hold the golden sphere. */
const kazakhstan: NationalSymbol = (pen) => {
  const trunk = pen.poly([[-7, 50], [7, 50], [4, -12], [-4, -12]]);
  const branches = [-1, 1].map((side) => limb(pen, [[side * 3, -10, 3.4], [side * 10, -26, 2.8], [side * 18, -40, 2.2], [side * 18, -54, 1.4]]) + limb(pen, [[side * 2, -12, 2.6], [side * 6, -30, 2.2], [side * 8, -40, 1.6]])).join("");
  const sphere = pen.circle(0, -46, 15);
  const meridians = `M${pen.xy(-15, -46)}Q${pen.xy(0, -38)} ${pen.xy(15, -46)}M${pen.xy(0, -61)}Q${pen.xy(-8, -46)} ${pen.xy(0, -31)}M${pen.xy(0, -61)}Q${pen.xy(8, -46)} ${pen.xy(0, -31)}`;
  const steps = [0, 1, 2].map((i) => pen.poly([[-30 + i * 6, 56 - i * 3], [30 - i * 6, 56 - i * 3], [30 - i * 6, 53 - i * 3], [-30 + i * 6, 53 - i * 3]])).join("");
  const city = pen.poly([[-62, 50], [-62, 28], [-54, 28], [-54, 20], [-46, 20], [-46, 34], [-38, 34], [-38, 50]]) + pen.poly([[38, 50], [38, 30], [46, 30], [46, 14], [54, 14], [54, 26], [62, 26], [62, 50]]);
  return [
    pen.engrave(city, { angle: 90, spacing: 2.4, width: 0.35, outline: 0.9 }),
    pen.engrave(steps, { angle: 0, spacing: 1.2, width: 0.4, outline: 0.8 }),
    pen.engrave(trunk, { angle: 90, spacing: 4, width: 0.3, outline: 1.2 }),
    pen.engrave(branches, { angle: 90, spacing: 4, width: 0.3, outline: 1 }),
    pen.engrave(sphere, { angle: 45, spacing: 1.3, width: 0.5, outline: 1.3 }),
    pen.line(meridians, { width: 0.8 }),
  ].join("");
};

/** Kyrgyzstan: a snow leopard at rest on the rock, its long tail curled. */
const kyrgyzstan: NationalSymbol = (pen) => {
  // Lying on the rock with its head up, the heavy tail hanging over the edge, spotted with
  // open rosettes.
  const peaks = pen.poly([[-62, -16], [-44, -48], [-30, -34], [-12, -58], [8, -34], [26, -50], [46, -26], [62, -16]]);
  const snow = pen.poly([[-12, -58], [-4, -48], [-10, -50], [-16, -46], [-20, -50]]) + pen.poly([[26, -50], [32, -42], [26, -44], [20, -40]]);
  const rock = pen.smooth([[-62, 56], [-54, 34], [-30, 26], [18, 26], [44, 30], [56, 42], [58, 56]]);
  const body = pen.smooth([[-26, 2], [-6, -4], [16, -2], [32, 4], [38, 16], [30, 26], [-20, 26], [-30, 18]]);
  const head = pen.smooth([[-24, 4], [-28, -8], [-38, -16], [-50, -15], [-58, -6], [-58, 6], [-48, 12], [-34, 12]]);
  const ears = pen.smooth([[-34, -14], [-33, -21], [-28, -16]]) + pen.smooth([[-44, -16], [-45, -22], [-40, -19]]);
  const paws = limb(pen, [[-24, 18, 9], [-42, 22, 7], [-56, 23, 6.4]]);
  const tailSpine = quadPoints([34, 18], [64, 26], [50, 56], 12);
  const tail = ribbon(tailSpine, tailSpine.map((_, i) => 5.6 - i * 0.1));
  const rosettes = [[-16, 6], [-6, 14], [4, 4], [12, 16], [22, 6], [28, 16], [-18, 18], [-2, 22], ...tailSpine.filter((_, i) => i % 2 === 1)]
    .map(([x, y]) => pen.circle(x, y, 2)).join("");
  const spots = [[-40, -8], [-34, -4], [-44, 0]].map(([x, y]) => pen.circle(x, y, 0.9)).join("");
  return [
    pen.engrave(peaks, { angle: 60, spacing: 3, width: 0.35, outline: 1 }),
    pen.solid(snow, pen.palette.bg),
    pen.line(snow, { width: 0.8 }),
    pen.engrave(rock, { angle: 20, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1.1 }),
    pen.engrave(pen.poly(tail.outline), { angle: 0, spacing: 3, width: 0.35, outline: 1.2 }),
    pen.engrave(body, { angle: 0, spacing: 3, width: 0.35, outline: 1.3 }),
    pen.engrave(paws, { angle: 0, spacing: 3, width: 0.35, outline: 1.2 }),
    pen.engrave(head, { angle: 0, spacing: 3, width: 0.35, outline: 1.3 }),
    pen.engrave(ears, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.4, outline: 0.9 }),
    pen.line(rosettes, { width: 1.1 }),
    pen.solid(spots),
    pen.solid(pen.circle(-48, -7, 1.5)),
    pen.solid(pen.smooth([[-59, -2], [-55, -3], [-56, 1]])),
  ].join("");
};

/** Laos: the khaen, the bamboo mouth organ, and a frangipani, the dok champa. */
const laos: NationalSymbol = (pen) => {
  const tops = [-44, -52, -58, -64, -64, -58, -52, -44];
  const pipes = tops.map((top, i) => {
    const x = -14 + i * 4;
    return pen.poly([[x - 1.8, 56], [x + 1.8, 56], [x + 1.8, top], [x - 1.8, top]]);
  }).join("");
  const nodes = [-30, -2, 44].map((y) => `M${pen.xy(-16, y)}L${pen.xy(16, y)}`).join("");
  const chest = pen.smooth([[-18, 16], [0, 12], [18, 16], [20, 26], [18, 36], [0, 40], [-18, 36], [-20, 26]]);
  const mouthpiece = pen.poly([[-20, 23], [-34, 22], [-34, 30], [-20, 29]]);
  const flower = (cx: number, cy: number, r: number) => Array.from({ length: 5 }, (_, i) => {
    const a = (2 * Math.PI * i) / 5 - Math.PI / 2;
    const tip: Pt = [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    const side: Pt = [cx + r * 0.6 * Math.cos(a + 0.7), cy + r * 0.6 * Math.sin(a + 0.7)];
    return pen.smooth([[cx, cy], [side[0], side[1]], tip, [cx + r * 0.5 * Math.cos(a - 0.3), cy + r * 0.5 * Math.sin(a - 0.3)]]);
  }).join("");
  return [
    pen.engrave(pipes, { angle: 90, spacing: 1.4, width: 0.4, outline: 0.9 }),
    pen.line(nodes, { color: pen.palette.ink, width: 1.4 }),
    pen.engrave(mouthpiece, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.4, outline: 0.9 }),
    pen.engrave(chest, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.5, outline: 1.2 }),
    pen.line(`M${pen.xy(-18, 26)}Q${pen.xy(0, 22)} ${pen.xy(18, 26)}`, { color: pen.palette.accent, width: 1 }),
    pen.engrave(flower(-40, -30, 14), { angle: 30, spacing: 1.8, width: 0.45, outline: 1 }),
    pen.solid(pen.circle(-40, -30, 2.4), pen.palette.accent),
    pen.engrave(flower(40, 20, 11), { angle: 30, spacing: 1.8, width: 0.45, outline: 1 }),
    pen.solid(pen.circle(40, 20, 2), pen.palette.accent),
  ].join("");
};

/** Malaysia: the wau bulan, the moon kite, its bow above and its crescent below. */
const malaysia: NationalSymbol = (pen) => {
  // One frame: the head, the spread wings swept up at their tips, the narrow waist and the
  // crescent below; its bow above, and the painted scrolls over it.
  const right: Pt[] = [[6, -50], [6, -42], [20, -44], [44, -46], [62, -40], [56, -30], [40, -22], [18, -18], [8, -12], [7, 0], [20, 2], [36, -4], [52, -12], [48, 6], [36, 22], [18, 32]];
  const outline = pen.smooth([[0, -58], ...right, [0, 36], ...[...right].reverse().map(([x, y]): [number, number] => [-x, y])]);
  const bow = `M${pen.xy(-34, -56)}Q${pen.xy(0, -76)} ${pen.xy(34, -56)}M${pen.xy(-34, -56)}L${pen.xy(34, -56)}`;
  const scrolls = [-1, 1].map((side) => [
    pen.smooth([[side * 12, -30], [side * 22, -38], [side * 32, -34], [side * 28, -28], [side * 22, -30]], false),
    pen.smooth([[side * 36, -34], [side * 46, -40], [side * 54, -36], [side * 50, -32]], false),
    pen.smooth([[side * 8, 14], [side * 20, 18], [side * 30, 10], [side * 26, 6], [side * 20, 8]], false),
    pen.smooth([[side * 34, 6], [side * 42, 0], [side * 46, -6]], false),
  ].join("")).join("");
  const spine = `M${pen.xy(0, -56)}L${pen.xy(0, 34)}M${pen.xy(-58, -38)}Q${pen.xy(0, -26)} ${pen.xy(58, -38)}`;
  const tassels = [-1, 1].map((side) => `M${pen.xy(side * 62, -40)}L${pen.xy(side * 66, -28)}M${pen.xy(side * 52, -12)}L${pen.xy(side * 58, -2)}`).join("");
  return [
    pen.line(bow, { width: 1.3 }),
    pen.line(tassels, { color: pen.palette.accent, width: 1.2 }),
    pen.engrave(outline, { angle: 0, spacing: 2.2, width: 0.45, outline: 1.3 }),
    pen.line(spine, { width: 0.9, opacity: 0.8 }),
    pen.line(scrolls, { color: pen.palette.ink, width: 1.2 }),
    pen.solid(pen.circle(0, -46, 2.4)),
    pen.line(`M${pen.xy(0, 36)}Q${pen.xy(8, 50)} ${pen.xy(-2, 64)}`, { width: 0.9, opacity: 0.7 }),
  ].join("");
};

/** The Maldives: an atoll, its ring of reef and palm islands round the lagoon. */
const maldives: NationalSymbol = (pen) => {
  const ellipse = (cx: number, cy: number, rx: number, ry: number) => pen.smooth(Array.from({ length: 24 }, (_, i): [number, number] => {
    const a = (2 * Math.PI * i) / 24;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  }));
  const ocean = ellipse(0, 20, 64, 34);
  const reef = ellipse(0, 20, 50, 24);
  const lagoon = ellipse(0, 20, 42, 18);
  const islet = (x: number, y: number, w: number) => pen.smooth([[x - w, y], [x, y - 3], [x + w, y], [x, y + 3]]);
  return [
    pen.engrave(ocean, { angle: 0, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 0.9 }),
    pen.solid(reef, pen.palette.bg),
    pen.line(reef, { width: 1 }),
    pen.engrave(lagoon, { angle: 0, spacing: 3, width: 0.35, outline: 0.9 }),
    pen.engrave(islet(-44, 12, 8) + islet(40, 30, 9) + islet(24, 2, 7), { angle: 90, spacing: 1.4, width: 0.4, outline: 0.9 }),
    palm(pen, [-44, 12], [-48, -4], 5),
    palm(pen, [24, 2], [26, -12], 4.4),
    palm(pen, [40, 30], [44, 14], 5),
    pen.engrave(islet(-6, 44, 16), { angle: 90, spacing: 1.4, width: 0.4, outline: 1 }),
    palm(pen, [-10, 44], [-18, 8], 8),
    palm(pen, [0, 44], [8, 16], 7),
  ].join("");
};

/** Mongolia: a ger on the open steppe. */
const mongolia: NationalSymbol = (pen) => {
  const hills = `M${pen.xy(-64, 6)}Q${pen.xy(-34, -20)} ${pen.xy(-6, 2)}Q${pen.xy(24, -24)} ${pen.xy(64, 4)}`;
  const walls = pen.smooth([[-36, 8], [0, 10], [36, 8], [36, 44], [0, 48], [-36, 44]]);
  const roof = pen.poly([[-38, 10], [-8, -18], [8, -18], [38, 10], [0, 14]]);
  const crown = pen.smooth([[-9, -18], [0, -21], [9, -18], [0, -15]]);
  const bands = [18, 36].map((y) => pen.smooth([[-36, y], [0, y + 3], [36, y]], false)).join("") + pen.smooth([[-36, 11], [0, 14], [36, 11]], false);
  const ribs = [-24, -12, 12, 24].map((x) => `M${pen.xy(x * 0.25, -17)}L${pen.xy(x * 1.25, 10)}`).join("");
  const door = pen.poly([[-7, 47], [7, 47], [7, 24], [-7, 24]]);
  const pipe = pen.poly([[12, -16], [16, -16], [16, -30], [12, -30]]);
  const smoke = pen.smooth([[14, -32], [10, -40], [16, -48], [12, -56]], false);
  return [
    pen.line(hills, { color: pen.palette.accent, width: 1.2 }),
    pen.line(smoke, { color: pen.palette.accent, width: 1.1 }),
    pen.engrave(pipe, { angle: 90, spacing: 1, color: pen.palette.ink, width: 0.4, outline: 0.9 }),
    pen.engrave(walls, { angle: 90, spacing: 3.4, width: 0.3, outline: 1.3 }),
    pen.engrave(roof, { angle: 0, spacing: 3.4, width: 0.3, outline: 1.3 }),
    pen.line(ribs, { width: 0.8, opacity: 0.8 }),
    pen.engrave(crown, { angle: 0, spacing: 1, color: pen.palette.ink, width: 0.4, outline: 1 }),
    pen.line(bands, { width: 1.4 }),
    pen.engrave(door, { angle: 45, spacing: 1.2, color: pen.palette.accent, width: 0.5, outline: 1.1 }),
    pen.line(`M${pen.xy(-7, 36)}L${pen.xy(7, 36)}M${pen.xy(0, 24)}L${pen.xy(0, 47)}`, { width: 0.8 }),
    ground(pen, -62, 62, 50),
  ].join("");
};

/** Myanmar: a fisherman of Inle Lake, rowing with his leg, his conical net held up. */
const myanmar: NationalSymbol = (pen) => {
  const boat = pen.smooth([[-62, 36], [-40, 44], [34, 44], [60, 34], [34, 40], [-40, 40]]);
  const netFrame = pen.poly([[10, -54], [34, 22], [-14, 22]]);
  const netRibs = [-8, 0, 8, 16, 24, 28].map((x) => `M${pen.xy(10, -54)}L${pen.xy(x, 22)}`).join("");
  const netRings = [-30, -10, 8].map((y) => {
    const t = (y + 54) / 76;
    return `M${pen.xy(10 - 24 * t, y)}L${pen.xy(10 + 24 * t, y)}`;
  }).join("");
  const standing = limb(pen, [[-34, 38, 3.4], [-33, 20, 3.8], [-32, 2, 4.4]]);
  const torso = pen.smooth([[-37, 2], [-36, -12], [-32, -24], [-26, -22], [-26, -8], [-28, 4]]);
  const head = pen.circle(-30, -30, 4.6);
  const hat = pen.poly([[-38, -32], [-22, -32], [-30, -40]]);
  const raised = limb(pen, [[-30, 2, 4.4], [-18, 2, 3.6], [-12, 12, 3], [-10, 16, 2.6]]);
  const oar = `M${pen.xy(-40, -18)}L${pen.xy(-4, 56)}`;
  const arms = pen.smooth([[-28, -20], [-16, -26], [-2, -30], [6, -38]], false) + pen.smooth([[-34, -18], [-38, -14], [-36, -8]], false);
  return [
    pen.engrave(netFrame, { angle: 60, spacing: 3.2, width: 0.3, outline: 1.1 }),
    pen.line(netRibs + netRings, { color: pen.palette.accent, width: 0.8 }),
    pen.line(oar, { width: 1.8 }),
    pen.engrave(boat, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1.1 }),
    pen.engrave(standing + raised, { angle: 90, spacing: 1.1, color: pen.palette.ink, width: 0.45, outline: 0.9 }),
    pen.engrave(torso, { angle: 90, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.line(arms, { width: 2.4 }),
    pen.solid(head),
    pen.engrave(hat, { angle: 0, spacing: 1.1, width: 0.4, outline: 0.9 }),
    waves(pen, [48, 55]),
  ].join("");
};

/** Singapore: the orchid Vanda Miss Joaquim, its broad lip spotted. */
const singapore: NationalSymbol = (pen) => {
  const centre: Pt = [0, -16];
  const petal = (degrees: number, length: number, width: number) => {
    const a = (degrees * Math.PI) / 180;
    return blade(pen, centre, [centre[0] + length * Math.cos(a), centre[1] + length * Math.sin(a)], width, 0.6);
  };
  const back = petal(-90, 46, 20) + petal(-152, 50, 22) + petal(-28, 50, 22);
  const lower = petal(140, 40, 18) + petal(40, 40, 18);
  const lip = pen.smooth([[0, -10], [14, 0], [30, 18], [28, 34], [16, 46], [0, 42], [-16, 46], [-28, 34], [-30, 18], [-14, 0]]);
  const veins = [-26, -14, -4, 4, 14, 26].map((x) => `M${pen.xy(0, -2)}Q${pen.xy(x * 0.5, 16)} ${pen.xy(x, 38 - Math.abs(x) * 0.3)}`).join("");
  const spots = [[-6, 6], [6, 6], [0, 12], [-10, 14], [10, 14]].map(([x, y]) => pen.circle(x, y, 1.6)).join("");
  const stem = pen.smooth([[44, 62], [48, 30], [40, 6], [22, -10]], false);
  const bud = pen.smooth([[44, 22], [52, 14], [56, 20], [50, 28]]);
  return [
    pen.line(stem, { width: 1.8 }),
    pen.engrave(bud, { angle: 30, spacing: 1.4, width: 0.4, outline: 0.9 }),
    pen.engrave(back, { angle: 20, spacing: 2, width: 0.45, outline: 1.2 }),
    pen.engrave(lower, { angle: -20, spacing: 2, width: 0.45, outline: 1.2 }),
    pen.engrave(lip, { angle: 70, spacing: 1.3, color: pen.palette.ink, width: 0.5, outline: 1.3 }),
    pen.line(veins, { color: pen.palette.bg, width: 0.9 }),
    pen.solid(spots, pen.palette.accent),
    pen.engrave(pen.smooth([[-5, -20], [5, -20], [4, -4], [-4, -4]]), { angle: 0, spacing: 1, width: 0.4, outline: 1 }),
  ].join("");
};

/** Sri Lanka: the rock of Sigiriya rising sheer from the forest, the water gardens before it. */
const sriLanka: NationalSymbol = (pen) => {
  const rock = pen.smooth([[-40, 26], [-42, 6], [-45, -14], [-40, -30], [-30, -38], [-12, -42], [8, -45], [24, -41], [36, -31], [40, -12], [42, 8], [45, 26]]);
  const seams = [
    pen.smooth([[-34, -30], [-30, -10], [-33, 10], [-30, 24]], false),
    pen.smooth([[-16, -38], [-12, -18], [-16, 2], [-12, 22]], false),
    pen.smooth([[4, -40], [8, -20], [4, 0], [8, 22]], false),
    pen.smooth([[24, -36], [28, -14], [24, 6], [28, 24]], false),
    pen.smooth([[-38, -26], [-10, -32], [20, -30], [36, -24]], false),
  ].join("");
  // The forest's edge as a run of rounded crowns.
  // The forest's edge as a run of rounded crowns, falling away at either end like a hill.
  const canopy = (y: number, from: number, to: number, phase: number) => {
    const count = Math.round((to - from) / 12);
    const width = (to - from) / count;
    const radius = Math.round(width * 0.6 * pen.k * 100) / 100;
    const height = (x: number) => y + 12 * (x / Math.max(Math.abs(from), Math.abs(to))) ** 2;
    const crowns = Array.from({ length: count }, (_, i) => {
      const x = from + (i + 1) * width;
      return `A${radius} ${radius} 0 0 1 ${pen.xy(x, height(x) - 2 * Math.abs(Math.sin((i + 1) * 1.3 + phase)))}`;
    }).join("");
    return `M${pen.xy(from, height(from))}${crowns}Q${pen.xy(0, y + 26)} ${pen.xy(from, height(from))}Z`;
  };
  return [
    pen.engrave(rock, { angle: 80, spacing: 1.5, color: pen.palette.ink, width: 0.45, outline: 1.3 }),
    pen.line(seams, { color: pen.palette.bg, width: 1 }),
    pen.engrave(canopy(22, -62, 62, 0), { angle: 45, spacing: 2.2, width: 0.4, outline: 1 }),
    pen.engrave(canopy(32, -54, 54, 1.7), { angle: -45, spacing: 1.4, width: 0.45, outline: 1 }),
    ground(pen, -60, 60, 50),
  ].join("");
};

/** Tajikistan: the Marco Polo sheep of the Pamirs, its horns in open spirals. */
const tajikistan: NationalSymbol = (pen) => {
  const peaks = pen.poly([[-62, -14], [-46, -48], [-30, -30], [-12, -56], [10, -30], [30, -50], [48, -26], [62, -14]]);
  const body = pen.smooth([[-24, -10], [0, -14], [22, -12], [34, -4], [36, 10], [26, 18], [0, 18], [-20, 16], [-28, 6]]);
  const head = pen.smooth([[-24, -10], [-30, -22], [-40, -26], [-50, -22], [-56, -12], [-52, -8], [-42, -10], [-30, 4]]);
  const spiral = Array.from({ length: 14 }, (_, i): Pt => {
    const a = -Math.PI * 0.55 + (i / 13) * Math.PI * 1.7;
    const r = 6 + i * 1.3;
    return [-32 + r * Math.cos(a), -26 + r * Math.sin(a) * 0.9];
  });
  const horn = ribbon(spiral, spiral.map((_, i) => 3.8 - i * 0.22));
  const ridges = spiral.slice(1, -1).map((_, i) => `M${pen.xy(horn.left[i + 1][0], horn.left[i + 1][1])}L${pen.xy(horn.right[i + 1][0], horn.right[i + 1][1])}`).join("");
  const leg = (x: number) => limb(pen, [[x, 14, 5], [x, 34, 3], [x, 52, 2.6]]);
  const ruff = `M${pen.xy(-28, 2)}L${pen.xy(-30, 12)}M${pen.xy(-24, 4)}L${pen.xy(-25, 14)}M${pen.xy(-20, 6)}L${pen.xy(-20, 14)}`;
  return [
    pen.engrave(peaks, { angle: 60, spacing: 3, width: 0.35, outline: 1 }),
    ground(pen, -58, 58, 56),
    pen.engrave(leg(-12) + leg(28), { angle: 90, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 0.9 }),
    pen.engrave(body, { angle: 20, spacing: 1.6, color: pen.palette.ink, width: 0.5, outline: 1.3 }),
    pen.engrave(leg(-20) + leg(20), { angle: 90, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 0.9 }),
    pen.line(ruff, { color: pen.palette.bg, width: 1.1 }),
    pen.engrave(head, { angle: 20, spacing: 1.6, color: pen.palette.ink, width: 0.5, outline: 1.2 }),
    pen.engrave(pen.poly(horn.outline), { angle: 0, spacing: 1.4, width: 0.45, outline: 1.1 }),
    pen.line(ridges, { width: 0.7 }),
    pen.solid(pen.circle(-44, -18, 1.3), pen.palette.bg),
  ].join("");
};

/** Thailand: the elephant, its trunk raised. */
const thailand: NationalSymbol = (pen) => {
  const body = pen.smooth([[-20, -30], [0, -36], [22, -32], [38, -20], [42, 0], [40, 18], [30, 24], [10, 24], [-14, 24], [-26, 16]]);
  const head = pen.smooth([[-20, -30], [-28, -40], [-34, -44], [-40, -40], [-48, -32], [-50, -18], [-46, -6], [-40, 4], [-30, 10], [-24, 16]]);
  const trunk = limb(pen, [[-44, -4, 9], [-52, 8, 6.4], [-60, 0, 5], [-60, -14, 3.8], [-54, -24, 2.8]]);
  const ear = pen.smooth([[-32, -30], [-22, -28], [-18, -12], [-24, -2], [-34, -8]]);
  const tusk = pen.smooth([[-42, 2], [-50, 10], [-54, 10], [-46, 4]]);
  const leg = (x: number) => pen.poly([[x - 5, 16], [x + 5, 16], [x + 5, 54], [x - 5, 54]]);
  const toes = [-26, -12, 22, 34].map((x) => `M${pen.xy(x - 3, 53)}Q${pen.xy(x - 1.5, 50)} ${pen.xy(x, 53)}M${pen.xy(x, 53)}Q${pen.xy(x + 1.5, 50)} ${pen.xy(x + 3, 53)}`).join("");
  const wrinkles = [-54, -60, -58].map((_, i) => `M${pen.xy(-56 + i * 2, -2 - i * 7)}L${pen.xy(-50 + i * 2, 0 - i * 7)}`).join("");
  return [
    ground(pen, -62, 58, 56),
    pen.engrave(leg(-12) + leg(34), { angle: 90, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.line(`M${pen.xy(40, -4)}Q${pen.xy(46, 10)} ${pen.xy(44, 24)}`, { width: 1.4 }),
    pen.engrave(body, { angle: 60, spacing: 2, width: 0.45, outline: 1.3 }),
    pen.engrave(leg(-26) + leg(22), { angle: 90, spacing: 2, width: 0.45, outline: 1.1 }),
    pen.line(toes, { width: 0.9 }),
    pen.engrave(head, { angle: 60, spacing: 2, width: 0.45, outline: 1.3 }),
    pen.engrave(trunk, { angle: 60, spacing: 2, width: 0.45, outline: 1.2 }),
    pen.line(wrinkles, { width: 0.8 }),
    pen.engrave(ear, { angle: 20, spacing: 1.3, color: pen.palette.ink, width: 0.45, outline: 1.1 }),
    pen.solid(tusk, pen.palette.bg),
    pen.line(tusk, { width: 0.9 }),
    pen.solid(pen.circle(-40, -22, 1.4)),
  ].join("");
};

/** Timor-Leste: the crocodile of the island's story, on the riverbank. */
const timorLeste: NationalSymbol = (pen) => {
  // In profile on the bank: the long snout and its teeth, the eye raised, the ridged back and
  // the long tail.
  const body = pen.smooth([
    [-64, 4], [-56, 0], [-44, -1], [-36, -5], [-32, -9], [-27, -5], [-16, -7], [0, -12], [16, -12], [30, -9], [42, -5], [54, -2], [62, 0],
    [60, 3], [50, 5], [38, 8], [24, 12], [10, 16], [-8, 16], [-20, 13], [-32, 10], [-46, 9], [-58, 8],
  ]);
  const scutes = Array.from({ length: 16 }, (_, i) => {
    const x = -22 + i * 5;
    const y = x < 8 ? -7 - ((x + 22) / 30) * 5 : -12 + ((x - 8) / 54) * 12;
    return pen.poly([[x - 2, y + 0.6], [x, y - 3], [x + 2, y + 0.6]]);
  }).join("");
  const teeth = Array.from({ length: 8 }, (_, i) => `M${pen.xy(-62 + i * 3.4, 5)}L${pen.xy(-60.3 + i * 3.4, 2.6)}L${pen.xy(-58.6 + i * 3.4, 5)}`).join("");
  const leg = (x: number, forward: number, width: number) => limb(pen, [[x, 10, width], [x + forward * 0.6, 20, width * 0.7], [x + forward, 28, width * 0.6]]);
  const foot = (x: number) => `M${pen.xy(x - 5, 29)}L${pen.xy(x + 4, 29)}M${pen.xy(x - 4, 29)}L${pen.xy(x - 7, 31)}M${pen.xy(x, 29)}L${pen.xy(x - 2, 31)}`;
  const bank = pen.smooth([[-64, 30], [-20, 28], [20, 30], [64, 28], [64, 36], [-64, 36]]);
  const reeds = [-54, -48, 46, 52, 58].map((x, i) => `M${pen.xy(x, 30)}Q${pen.xy(x - 2, 10)} ${pen.xy(x + (i % 2 === 0 ? -4 : 3), -8 + (i % 3) * 4)}`).join("");
  return [
    pen.line(reeds, { color: pen.palette.accent, width: 1.1 }),
    pen.engrave(bank, { angle: 0, spacing: 3, width: 0.35, outline: 1 }),
    waves(pen, [42, 50]),
    pen.engrave(leg(-12, 4, 6) + leg(30, -4, 7), { angle: 30, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 0.9 }),
    pen.engrave(body, { angle: 30, spacing: 1.4, color: pen.palette.ink, width: 0.5, outline: 1.3 }),
    pen.solid(scutes),
    pen.line(teeth, { color: pen.palette.bg, width: 0.8 }),
    pen.line(`M${pen.xy(-62, 5)}L${pen.xy(-36, 5)}`, { width: 0.9 }),
    pen.engrave(leg(-20, -4, 7) + leg(20, 4, 8), { angle: 30, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.line(foot(-24) + foot(24), { width: 1.2 }),
    pen.solid(pen.circle(-31, -6, 1.6), pen.palette.bg),
    pen.solid(pen.circle(-31, -6, 0.7)),
  ].join("");
};

/** Turkmenistan: the burning crater of Darvaza in the desert. */
const turkmenistan: NationalSymbol = (pen) => {
  // The pit seen from its lip: dark walls, the fire rising from the far side of it in tongues,
  // and the sand in front hiding their roots.
  const dunes = `M${pen.xy(-64, -16)}Q${pen.xy(-36, -32)} ${pen.xy(-8, -18)}Q${pen.xy(24, -34)} ${pen.xy(64, -14)}`;
  const pit = pen.smooth(Array.from({ length: 24 }, (_, i): [number, number] => {
    const a = (2 * Math.PI * i) / 24;
    return [50 * Math.cos(a), 20 + 16 * Math.sin(a)];
  }));
  const flame = (x: number, base: number, height: number) => pen.smooth([
    [x - 5, base], [x - 6, base - height * 0.3], [x - 1, base - height * 0.6], [x - 3, base - height * 0.85], [x + 1, base - height],
    [x + 3, base - height * 0.7], [x + 6, base - height * 0.4], [x + 5, base],
  ]);
  const far = [[-38, 26, 18], [-26, 30, 30], [-14, 32, 40], [-2, 34, 46], [10, 34, 38], [22, 32, 44], [34, 30, 26], [44, 26, 16]]
    .map(([x, base, h]) => flame(x, base, h)).join("");
  const near = [[-32, 34, 14], [-8, 36, 22], [16, 36, 18], [36, 34, 12]].map(([x, base, h]) => flame(x, base, h)).join("");
  const front = `M${pen.xy(-50, 20)}Q${pen.xy(-50, 36)} ${pen.xy(0, 36)}Q${pen.xy(50, 36)} ${pen.xy(50, 20)}L${pen.xy(60, 50)}L${pen.xy(-60, 50)}Z`;
  const sand = pen.poly([[-64, -4], [64, -4], [62, 20], [-62, 20]]);
  const sparks = [[-20, -26], [4, -30], [16, -20], [-6, -40], [28, -28]].map(([x, y]) => pen.circle(x, y, 1)).join("");
  return [
    pen.line(dunes, { color: pen.palette.accent, width: 1.2 }),
    pen.engrave(sand, { angle: 0, spacing: 4, width: 0.3, outline: 0 }),
    pen.engrave(pit, { angle: 0, spacing: 1.1, color: pen.palette.ink, width: 0.5, outline: 1.3 }),
    pen.solid(far, pen.palette.accent),
    pen.line(far, { color: pen.palette.bg, width: 0.7 }),
    pen.solid(near),
    pen.line(near, { color: pen.palette.accent, width: 0.8 }),
    pen.engrave(front, { angle: 0, spacing: 4, width: 0.3, outline: 0 }),
    pen.line(`M${pen.xy(-50, 20)}Q${pen.xy(-50, 36)} ${pen.xy(0, 36)}Q${pen.xy(50, 36)} ${pen.xy(50, 20)}`, { width: 1.4 }),
    pen.solid(sparks, pen.palette.accent),
  ].join("");
};

/** Uzbekistan: the Registan of Samarkand, its great portal, minarets and ribbed dome. */
const uzbekistan: NationalSymbol = (pen) => {
  const portal = pen.poly([[-22, 50], [22, 50], [22, -30], [-22, -30]]);
  const arch = `M${pen.xy(-12, 50)}L${pen.xy(-12, 4)}Q${pen.xy(-12, -14)} ${pen.xy(0, -20)}Q${pen.xy(12, -14)} ${pen.xy(12, 4)}L${pen.xy(12, 50)}Z`;
  const dome = pen.smooth([[-16, -30], [-18, -42], [-10, -54], [0, -58], [10, -54], [18, -42], [16, -30]]);
  const ribs = [-10, -5, 0, 5, 10].map((x) => `M${pen.xy(x * 0.2, -57)}Q${pen.xy(x * 1.6, -46)} ${pen.xy(x * 1.4, -31)}`).join("");
  const minaret = (x: number) => pen.poly([[x - 4, 50], [x + 4, 50], [x + 3, -34], [x - 3, -34]]) + pen.poly([[x - 5, -34], [x + 5, -34], [x + 4, -40], [x - 4, -40]]);
  const wings = pen.poly([[-62, 50], [-34, 50], [-34, 0], [-62, 0]]) + pen.poly([[34, 50], [62, 50], [62, 0], [34, 0]]);
  const wingArches = [-48, 48].map((x) => `M${pen.xy(x - 6, 50)}L${pen.xy(x - 6, 22)}Q${pen.xy(x, 12)} ${pen.xy(x + 6, 22)}L${pen.xy(x + 6, 50)}Z`).join("");
  const tiles = [-26, -22].map((y) => `M${pen.xy(-22, y)}L${pen.xy(22, y)}`).join("") + [4, 8].map((y) => `M${pen.xy(-62, y)}L${pen.xy(-34, y)}M${pen.xy(34, y)}L${pen.xy(62, y)}`).join("");
  return [
    pen.engrave(wings, { angle: 0, spacing: 2.4, width: 0.4, outline: 1.1 }),
    pen.solid(wingArches, pen.palette.bg),
    pen.engrave(wingArches, { angle: 90, spacing: 1.2, color: pen.palette.ink, width: 0.4, outline: 0.9 }),
    pen.engrave(dome, { angle: 90, spacing: 2, width: 0.4, outline: 1.2 }),
    pen.line(ribs, { color: pen.palette.ink, width: 0.8 }),
    pen.engrave(minaret(-28) + minaret(28), { angle: 0, spacing: 2, width: 0.4, outline: 1 }),
    pen.engrave(portal, { angle: 0, spacing: 2.4, width: 0.4, outline: 1.3 }),
    pen.engrave(arch, { angle: 90, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1.1 }),
    pen.line(tiles, { color: pen.palette.accent, width: 1.3 }),
    ground(pen, -64, 64, 50),
  ].join("");
};

/** Vietnam: Ha Long Bay, the limestone towers in the water and a junk under its sails. */
const vietnam: NationalSymbol = (pen) => {
  // Limestone towers, sheer and overgrown, standing out of the water; a junk before them
  // under its ribbed sails.
  const karst = (x: number, width: number, height: number, seed: number) => {
    const half = width / 2;
    const top = 30 - height;
    return pen.smooth([
      [x - half, 30], [x - half - 2, 30 - height * 0.3], [x - half + 1, 30 - height * 0.6], [x - half * 0.7, top + 6 + seed],
      [x - half * 0.3, top], [x + half * 0.2, top + 3 - seed], [x + half * 0.6, top + 2], [x + half + 1, 30 - height * 0.55],
      [x + half - 1, 30 - height * 0.25], [x + half, 30],
    ]);
  };
  const back = karst(-38, 30, 70, 2) + karst(30, 34, 58, -1) + karst(54, 16, 36, 1);
  const front = karst(-10, 20, 48, 1) + karst(-56, 12, 30, 0);
  const growth = [[-44, -30], [-32, -34], [22, -20], [34, -24], [-12, -10], [-4, -14]].map(([x, y]) => pen.smooth([[x, y], [x + 3, y - 3], [x + 6, y]], false)).join("");
  const hull = pen.smooth([[8, 44], [16, 50], [44, 50], [54, 40], [44, 44], [16, 46]]);
  const sail = (x: number, bottom: number, height: number, width: number) => {
    const edge = Array.from({ length: 7 }, (_, i): [number, number] => {
      const a = -Math.PI / 2 + (i / 6) * Math.PI * 0.5;
      return [x + width * Math.cos(a), bottom - height * 0.1 + height * 0.9 * Math.sin(a)];
    });
    const shape = pen.poly([[x, bottom - height * 0.1], ...edge, [x + width * 0.9, bottom - 2], [x, bottom - 2]]);
    const ribs = edge.slice(1, -1).map(([ex, ey]) => `M${pen.xy(x, bottom - height * 0.1)}L${pen.xy(ex, ey)}`).join("");
    return { shape, ribs };
  };
  const main = sail(24, 44, 40, 20);
  const fore = sail(40, 44, 28, 14);
  return [
    pen.engrave(back, { angle: 80, spacing: 2.6, width: 0.4, outline: 1.1 }),
    pen.engrave(front, { angle: 80, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1.1 }),
    pen.line(growth, { width: 1 }),
    waves(pen, [34, 56]),
    pen.engrave(main.shape + fore.shape, { angle: 0, spacing: 1.6, color: pen.palette.accent, width: 0.55, outline: 1 }),
    pen.line(main.ribs + fore.ribs, { width: 0.9 }),
    pen.line(`M${pen.xy(24, 46)}L${pen.xy(24, 2)}M${pen.xy(40, 46)}L${pen.xy(40, 14)}`, { width: 1.2 }),
    pen.engrave(hull, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1.1 }),
  ].join("");
};

/** Nepal: the greater one-horned rhinoceros of Chitwan, in its folds of hide. */
const nepal: NationalSymbol = (pen) => {
  const body = pen.smooth([[-24, -22], [0, -28], [22, -24], [36, -12], [40, 4], [36, 18], [24, 22], [-4, 22], [-22, 20], [-30, 10]]);
  const head = pen.smooth([[-22, -24], [-32, -24], [-42, -18], [-52, -8], [-60, 2], [-58, 10], [-46, 12], [-34, 10], [-28, 10]]);
  const horn = pen.smooth([[-52, -4], [-56, -14], [-60, -24], [-54, -14], [-46, -6]]);
  const ears = pen.poly([[-28, -24], [-26, -34], [-22, -24]]) + pen.poly([[-34, -22], [-34, -31], [-30, -22]]);
  const leg = (x: number) => limb(pen, [[x, 14, 11], [x, 34, 9], [x, 52, 9]]);
  const folds = [
    pen.smooth([[-24, -20], [-20, -4], [-24, 18]], false),
    pen.smooth([[-8, -26], [-4, -6], [-10, 20]], false),
    pen.smooth([[20, -24], [16, -4], [22, 20]], false),
    pen.smooth([[-4, 0], [8, 4], [18, 0]], false),
  ].join("");
  const rivets = [[4, -16], [12, -12], [28, -10], [30, 4], [2, 8], [-16, 4], [-14, -12], [32, 14]].map(([x, y]) => pen.circle(x, y, 1)).join("");
  const grass = [-60, -54, 46, 52, 58].map((x) => `M${pen.xy(x, 56)}L${pen.xy(x - 3, 42)}M${pen.xy(x, 56)}L${pen.xy(x + 2, 44)}`).join("");
  return [
    ground(pen, -62, 62, 56),
    pen.engrave(leg(-10) + leg(30), { angle: 60, spacing: 1.3, color: pen.palette.ink, width: 0.5, outline: 1 }),
    pen.line(`M${pen.xy(38, -2)}Q${pen.xy(44, 6)} ${pen.xy(42, 16)}`, { width: 1.3 }),
    pen.engrave(body, { angle: 60, spacing: 1.3, color: pen.palette.ink, width: 0.5, outline: 1.3 }),
    pen.engrave(leg(-18) + leg(22), { angle: 60, spacing: 1.3, color: pen.palette.ink, width: 0.5, outline: 1 }),
    pen.line(folds, { color: pen.palette.bg, width: 1.3 }),
    pen.solid(rivets, pen.palette.bg),
    pen.engrave(head, { angle: 60, spacing: 1.3, color: pen.palette.ink, width: 0.5, outline: 1.3 }),
    pen.engrave(ears, { angle: 0, spacing: 1.2, width: 0.4, outline: 0.9 }),
    pen.engrave(horn, { angle: 0, spacing: 1.2, width: 0.45, outline: 1.1 }),
    pen.solid(pen.circle(-40, -12, 1.3), pen.palette.bg),
    pen.line(grass, { color: pen.palette.accent, width: 1 }),
  ].join("");
};

/** Israel: the hoopoe, its crest raised. */
const israel: NationalSymbol = (pen) => {
  const body = pen.smooth([[-18, -10], [-4, -14], [12, -6], [24, 6], [30, 18], [20, 24], [0, 22], [-14, 14], [-22, 2]]);
  const head = pen.smooth([[-14, -12], [-16, -26], [-24, -30], [-32, -26], [-32, -16], [-24, -8]]);
  const beak = limb(pen, [[-31, -22, 3], [-44, -20, 2], [-56, -12, 0.6]]);
  const crest = [-170, -150, -128, -106, -84, -62, -40, -20].map((degrees, i) => {
    const a = (degrees * Math.PI) / 180;
    const base: Pt = [-22, -24];
    const length = 22 + Math.sin((i / 7) * Math.PI) * 6;
    return { feather: blade(pen, base, [base[0] + length * Math.cos(a), base[1] + length * Math.sin(a)], 5, 0.55), tip: pen.circle(base[0] + length * 0.86 * Math.cos(a), base[1] + length * 0.86 * Math.sin(a), 2.2) };
  });
  const wing = pen.smooth([[-8, -8], [12, -6], [28, 8], [34, 22], [18, 20], [0, 8]]);
  const bars = [0, 8, 16, 24].map((x) => blade(pen, [x - 2, -6 + x * 0.3], [x + 4, 12 + x * 0.3], 4)).join("");
  const tail = pen.poly([[26, 14], [34, 16], [50, 38], [42, 42]]);
  const legs = `M${pen.xy(-4, 22)}L${pen.xy(-6, 40)}M${pen.xy(6, 22)}L${pen.xy(6, 40)}`;
  const branch = limb(pen, [[-60, 44, 4], [0, 40, 4.4], [60, 46, 3.6]]);
  return [
    pen.engrave(branch, { angle: 0, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.line(legs, { width: 1.4 }),
    pen.engrave(tail, { angle: 70, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.line(`M${pen.xy(38, 25)}L${pen.xy(31, 29)}`, { color: pen.palette.bg, width: 2.4 }),
    ...crest.map(({ feather }) => pen.engrave(feather, { angle: 90, spacing: 1.6, width: 0.45, outline: 0.9 })),
    pen.solid(crest.map(({ tip }) => tip).join("")),
    pen.engrave(body, { angle: 60, spacing: 2, width: 0.45, outline: 1.3 }),
    pen.engrave(wing, { angle: 0, spacing: 3, width: 0.3, outline: 1.1 }),
    pen.solid(bars),
    pen.engrave(head, { angle: 60, spacing: 2, width: 0.45, outline: 1.2 }),
    pen.engrave(beak, { angle: 0, spacing: 1, color: pen.palette.ink, width: 0.4, outline: 0.9 }),
    pen.solid(pen.circle(-25, -20, 1.5)),
  ].join("");
};

export const ASIA_REST_SYMBOLS: Readonly<Record<string, NationalSymbol>> = {
  af: afghanistan,
  bd: bangladesh,
  bt: bhutan,
  bn: brunei,
  kh: cambodia,
  kz: kazakhstan,
  kg: kyrgyzstan,
  la: laos,
  my: malaysia,
  mv: maldives,
  mn: mongolia,
  mm: myanmar,
  sg: singapore,
  lk: sriLanka,
  tj: tajikistan,
  th: thailand,
  tl: timorLeste,
  tm: turkmenistan,
  uz: uzbekistan,
  vn: vietnam,
  np: nepal,
  il: israel,
};
