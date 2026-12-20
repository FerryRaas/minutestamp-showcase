import { ground, quadPoints, type NationalSymbol, type Pen } from "@/lib/certificate/themes/designs/national/kit";
import { limbPoints, round } from "@/lib/certificate/themes/engrave";

// The Arab states' symbols.
// Each is a cultural or natural symbol known well beyond the country,
// and none is a flag, a coat of arms, a seal, religious text or a place of worship: the
// falcon, the dhow and the khanjar were set aside for that reason, as the state emblems
// of the United Arab Emirates, Qatar, Kuwait and Oman carry them.

type Pt = readonly [number, number];

const polar = ([cx, cy]: Pt, length: number, degrees: number): [number, number] => {
  const radians = ((degrees - 90) * Math.PI) / 180;
  return [cx + length * Math.cos(radians), cy + length * Math.sin(radians)];
};

/** A frond or a leafy spray: a curved stem with strokes off both sides, shortening to the tip. */
function frond(pen: Pen, from: Pt, degrees: number, length: number, droop: number, leaflet: number): string {
  const tip = polar(from, length, degrees);
  const control = polar(from, length * 0.62, degrees);
  const end: Pt = [tip[0], tip[1] + droop];
  // The stem rises past the straight line before it falls, so the frond arches.
  const stem = quadPoints(from, [control[0], control[1] - droop * 0.55], end, 16);
  const strokes: string[] = [];
  for (let i = 2; i < stem.length - 1; i += 1) {
    const [x, y] = stem[i];
    const [nx, ny] = stem[i + 1];
    const heading = (Math.atan2(ny - y, nx - x) * 180) / Math.PI;
    const size = leaflet * (1 - (i / stem.length) * 0.55);
    for (const side of [-1, 1]) {
      // Leaflets hang: each side's stroke leans towards the ground.
      const hang = Math.cos((heading * Math.PI) / 180) >= 0 ? 24 : -24;
      const a = ((heading + side * 55 + hang) * Math.PI) / 180;
      strokes.push(`M${pen.xy(x, y)}L${pen.xy(x + size * Math.cos(a), y + size * Math.sin(a))}`);
    }
  }
  return [
    pen.line(strokes.join(""), { color: pen.palette.accent, width: 0.8 }),
    pen.line(pen.smooth(stem, false), { width: 1.1 }),
  ].join("");
}

/** Saudi Arabia: a date palm, alone, heavy with dates. */
const saudiArabia: NationalSymbol = (pen) => {
  const trunk = limbPoints(
    Array.from({ length: 12 }, (_, i) => {
      const t = i / 11;
      return [3 * (1 - t) - 2 * t + 5 * t * (1 - t), 58 - 74 * t, 11 - 4.5 * t] as const;
    }),
  );
  const crown: Pt = [-2, -17];
  const fronds = [
    [-122, 44, 22], [-94, 54, 30], [-66, 52, 26], [-38, 44, 16], [-12, 36, 8], [14, 36, 8], [40, 44, 16], [68, 52, 26],
    [96, 54, 30], [124, 44, 22],
  ] as const;
  const cluster = (x: number, y: number) =>
    [[0, 0], [-4, 3], [4, 3], [-7, 7], [0, 7], [7, 7], [-4, 11], [4, 11], [0, 15]]
      .map(([dx, dy]) => pen.circle(x + dx * 0.8, y + dy * 0.8, 2.1))
      .join("");
  return [
    ground(pen, -50, 50, 58),
    pen.engrave(pen.poly(trunk), { angle: 0, spacing: 3.2, width: 0.9, color: pen.palette.ink }),
    pen.solid(cluster(-13, -8), pen.palette.accent),
    pen.line(cluster(-13, -8), { width: 0.6 }),
    pen.solid(cluster(9, -6), pen.palette.accent),
    pen.line(cluster(9, -6), { width: 0.6 }),
    ...fronds.map(([degrees, length, droop]) => frond(pen, crown, degrees, length, droop, 9)),
  ].join("");
};

/** The United Arab Emirates: the ghaf, the tree of the desert, broad and trailing. */
const unitedArabEmirates: NationalSymbol = (pen) => {
  const canopy = Array.from({ length: 48 }, (_, i): [number, number] => {
    const a = (2 * Math.PI * i) / 48;
    const wobble = 1 + 0.06 * Math.sin(9 * a) + 0.03 * Math.cos(5 * a);
    return [58 * wobble * Math.cos(a), -22 + 27 * wobble * Math.sin(a)];
  });
  const limb = (points: (readonly [number, number, number])[]) => pen.poly(limbPoints(points).map(([x, y]) => [x, y]));
  const strands = Array.from({ length: 13 }, (_, i) => {
    const x = -48 + i * 8;
    const top = -22 + 27 * Math.sqrt(Math.max(0, 1 - (x / 58) ** 2)) - 3;
    const length = 9 + ((i * 7) % 5) * 2;
    return `M${pen.xy(x, top)}Q${pen.xy(x + 2, top + length / 2)} ${pen.xy(x + 1, top + length)}`;
  }).join("");
  return [
    ground(pen, -54, 54, 58),
    pen.engrave(limb([[0, 58, 10], [-1, 38, 8], [-3, 22, 7], [-16, 4, 5], [-26, -8, 3]]), { angle: 0, spacing: 2.8, color: pen.palette.ink, width: 0.8 }),
    pen.engrave(limb([[-2, 26, 6], [10, 8, 5], [22, -8, 3]]), { angle: 0, spacing: 2.8, color: pen.palette.ink, width: 0.8 }),
    pen.engrave(limb([[-2, 20, 5], [2, 0, 4], [2, -14, 2.5]]), { angle: 0, spacing: 2.8, color: pen.palette.ink, width: 0.8 }),
    pen.engrave(pen.smooth(canopy), { angle: 30, spacing: 2.4 }),
    pen.line(strands, { color: pen.palette.accent, width: 0.9 }),
  ].join("");
};

/** Qatar: the Arabian oryx, in profile, its horns long and straight. */
const qatar: NationalSymbol = (pen) => {
  const body = pen.smooth([
    [-36, -18], [-33, -6], [-30, 6], [-26, 16], [-10, 20], [10, 20], [24, 17], [33, 10], [37, 0], [35, -8], [22, -11], [0, -11], [-18, -13], [-28, -20],
  ]);
  const head = pen.smooth([[-33, -27], [-40, -30], [-48, -26], [-56, -17], [-60, -11], [-57, -7], [-49, -7], [-40, -12], [-32, -16]]);
  // A foreleg and a hind leg, each slender, with a knee and a hoof; the hind one angled at the hock.
  const foreleg = (x: number) => pen.poly(limbPoints([[x, 14, 5], [x - 0.5, 30, 3.2], [x, 38, 3], [x - 0.3, 50, 2.6], [x - 1.2, 53, 3.2]]).map(([px, py]) => [px, py]));
  const hindleg = (x: number) => pen.poly(limbPoints([[x, 12, 6], [x + 3, 26, 4], [x + 0.5, 36, 3], [x + 1, 50, 2.6], [x, 53, 3.2]]).map(([px, py]) => [px, py]));
  const horn = (dx: number, dy: number) => pen.poly(limbPoints([[-39 + dx, -28 + dy, 2.8], [-26 + dx, -50 + dy, 2], [-12 + dx, -73 + dy, 0.6]]).map(([px, py]) => [px, py]));
  const rings = Array.from({ length: 7 }, (_, i) => {
    const t = 0.08 + i * 0.06;
    const [x, y] = [-39 + 27 * t, -28 - 45 * t];
    return `M${pen.xy(x - 1.8, y - 1)}L${pen.xy(x + 1.8, y + 1)}`;
  }).join("");
  const mask = pen.smooth([[-58, -10], [-52, -9], [-46, -15], [-42, -24], [-45, -26], [-50, -20]]);
  const cheek = pen.smooth([[-42, -12], [-37, -14], [-34, -20], [-38, -18]]);
  const tail = pen.smooth([[35, -6], [40, 0], [42, 10], [41, 20]], false);
  const tuft = pen.smooth([[39, 16], [43, 16], [43, 24], [41, 27], [39, 23]]);
  return [
    ground(pen, -58, 56, 55),
    pen.engrave(foreleg(-20), { angle: 90, spacing: 1.3, color: pen.palette.ink, width: 0.6, outline: 0.9 }),
    pen.engrave(hindleg(26), { angle: 90, spacing: 1.3, color: pen.palette.ink, width: 0.6, outline: 0.9 }),
    pen.engrave(horn(5, 1), { angle: 60, spacing: 1.2, color: pen.palette.ink, width: 0.5, outline: 0.9 }),
    pen.line(tail, { width: 1.3 }),
    pen.solid(tuft),
    pen.engrave(body, { angle: 20, spacing: 4.4, width: 0.4, outline: 1.3 }),
    pen.engrave(foreleg(-28), { angle: 90, spacing: 1.3, color: pen.palette.ink, width: 0.6, outline: 0.9 }),
    pen.engrave(hindleg(18), { angle: 90, spacing: 1.3, color: pen.palette.ink, width: 0.6, outline: 0.9 }),
    pen.engrave(head, { angle: 20, spacing: 4.4, width: 0.4, outline: 1.3 }),
    pen.solid(mask + cheek, pen.palette.ink, 0.9),
    pen.engrave(horn(0, 0), { angle: 60, spacing: 1.2, color: pen.palette.ink, width: 0.5, outline: 0.9 }),
    pen.line(rings, { color: pen.palette.accent, width: 0.8 }),
    pen.solid(pen.circle(-46, -20, 1.4), pen.palette.bg),
    pen.solid(pen.poly([[-35, -26], [-30, -33], [-31, -24]]), pen.palette.ink),
  ].join("");
};

/** Kuwait: the Kuwait Towers, their spheres over the sea. */
const kuwait: NationalSymbol = (pen) => {
  const needle = (x: number, bottom: number, top: number, base: number) => pen.poly([[x - base, bottom], [x + base, bottom], [x + 0.8, top], [x - 0.8, top]]);
  const sphere = (x: number, y: number, r: number) => {
    const discs = [] as string[];
    for (let row = -2; row <= 2; row += 1) {
      const ry = y + (row * r) / 3;
      const span = Math.sqrt(Math.max(0, r * r - (ry - y) ** 2)) * 0.8;
      for (let dx = -span; dx <= span + 0.1; dx += r / 3) discs.push(pen.circle(x + dx, ry, r / 11));
    }
    return [pen.engrave(pen.circle(x, y, r), { angle: -40, spacing: 2.2, width: 0.45 }), pen.solid(discs.join(""), pen.palette.accent)].join("");
  };
  const waves = [52, 57, 62].map((y, i) => pen.smooth(Array.from({ length: 9 }, (_, j): [number, number] => [-54 + j * 13.5, y + (j % 2 === 0 ? 0 : 2.4) + i * 0.3]), false)).join("");
  return [
    pen.line(waves, { color: pen.palette.accent, width: 0.9 }),
    pen.engrave(needle(30, 52, -30, 2.5), { angle: 90, spacing: 1.4, color: pen.palette.ink, width: 0.4 }),
    pen.engrave(needle(12, 52, -44, 3.2), { angle: 90, spacing: 1.4, color: pen.palette.ink, width: 0.4 }),
    sphere(12, -2, 14),
    pen.engrave(needle(-14, 52, -72, 4), { angle: 90, spacing: 1.4, color: pen.palette.ink, width: 0.4 }),
    sphere(-14, -16, 18),
    sphere(-14, -46, 9),
  ].join("");
};

/** Bahrain: a pearl in its open oyster. */
const bahrain: NationalSymbol = (pen) => {
  const lower = pen.smooth([[-52, 12], [-46, 30], [-26, 46], [0, 52], [26, 46], [46, 30], [52, 12], [26, 18], [0, 20], [-26, 18]]);
  const upper = pen.smooth([[-48, 6], [-44, -18], [-26, -38], [0, -44], [26, -38], [44, -18], [48, 6], [24, -2], [0, -4], [-24, -2]]);
  const ridges = Array.from({ length: 11 }, (_, i) => {
    const a = (Math.PI * (i + 1)) / 12;
    return `M${pen.xy(0, 56)}L${pen.xy(-50 * Math.cos(a), 56 - 40 * Math.sin(a))}`;
  }).join("");
  const growth = [0.35, 0.55, 0.75].map((f) => pen.smooth([[-46 * f, 4 - 2 * f], [-26 * f, -2 - 34 * f], [0, -4 - 40 * f], [26 * f, -2 - 34 * f], [46 * f, 4 - 2 * f]], false)).join("");
  return [
    pen.engrave(upper, { angle: 0, spacing: 3, width: 0.45 }),
    pen.line(growth, { color: pen.palette.accent, width: 0.8 }),
    pen.solid(lower, pen.palette.bg),
    pen.line(ridges, { color: pen.palette.accent, width: 0.7 }),
    pen.line(lower, { width: 1.2 }),
    pen.engrave(pen.circle(0, 10, 14), { angle: -35, spacing: 1.8, width: 0.35, outline: 1.3 }),
    pen.solid(pen.circle(-5, 5, 3.4), pen.palette.bg),
    pen.solid(pen.circle(-4.5, 5.5, 1.6), pen.palette.accent, 0.5),
  ].join("");
};

/** Oman: frankincense smoking in a mabkhara. */
const oman: NationalSymbol = (pen) => {
  const burner = pen.poly([[-20, 58], [20, 58], [16, 48], [9, 44], [9, 22], [26, 4], [26, -2], [-26, -2], [-26, 4], [-9, 22], [-9, 44], [-16, 48]]);
  const bands = [48, 40, 30, 22, 8].map((y) => {
    const half = y >= 44 ? 16 : y >= 22 ? 9 : 9 + ((22 - y) * 17) / 18;
    return `M${pen.xy(-half, y)}L${pen.xy(half, y)}`;
  }).join("");
  const teeth = Array.from({ length: 6 }, (_, i) => {
    const x = -7.5 + i * 3;
    return `M${pen.xy(x, 30)}L${pen.xy(x + 1.5, 26)}L${pen.xy(x + 3, 30)}`;
  }).join("");
  const smoke = [
    [[-6, -4], [-12, -18], [-4, -30], [-12, -44], [-6, -58], [-12, -68]],
    [[2, -4], [8, -16], [0, -30], [8, -42], [2, -54]],
    [[9, -4], [16, -12], [12, -22], [20, -32]],
  ].map((points) => pen.smooth(points as [number, number][], false)).join("");
  const resin = [[-14, -4], [-6, -6], [3, -5], [12, -4]].map(([x, y]) => pen.smooth([[x - 4, y + 2], [x - 2, y - 2], [x + 3, y - 1.5], [x + 4, y + 2]])).join("");
  return [
    pen.line(smoke, { color: pen.palette.accent, width: 1.2 }),
    pen.engrave(burner, { angle: 45, spacing: 2.6 }),
    pen.line(bands + teeth, { width: 0.9 }),
    pen.solid(resin, pen.palette.accent),
    pen.line(resin, { width: 0.6 }),
  ].join("");
};

/** Egypt: the pyramids of Giza, the sun over them. */
const egypt: NationalSymbol = (pen) => {
  const pyramid = (apex: Pt, left: Pt, front: Pt, right: Pt) => [
    pen.engrave(pen.poly([apex, left, front]), { angle: 0, spacing: 4, width: 0.45 }),
    pen.engrave(pen.poly([apex, front, right]), { angle: -60, spacing: 1.8, width: 0.55, color: pen.palette.ink }),
  ].join("");
  const rays = Array.from({ length: 12 }, (_, i) => {
    const [x1, y1] = polar([-30, -36], 13, i * 30);
    const [x2, y2] = polar([-30, -36], 18, i * 30);
    return `M${pen.xy(x1, y1)}L${pen.xy(x2, y2)}`;
  }).join("");
  return [
    pen.engrave(pen.circle(-30, -36, 9), { angle: 0, spacing: 2, width: 0.5 }),
    pen.line(rays, { color: pen.palette.accent, width: 1 }),
    pyramid([38, -4], [18, 36], [36, 44], [58, 34]),
    pyramid([4, -46], [-38, 38], [10, 50], [52, 36]),
    pyramid([-34, 4], [-58, 42], [-36, 50], [-16, 42]),
    ground(pen, -60, 60, 52),
  ].join("");
};

/** Jordan: the Treasury of Petra, cut into the rock. */
const jordan: NationalSymbol = (pen) => {
  const rock = pen.smooth([[-58, 56], [-62, 10], [-56, -36], [-38, -62], [0, -70], [38, -62], [56, -36], [62, 10], [58, 56]]);
  const facade = pen.poly([[-42, 54], [42, 54], [42, -54], [-42, -54]]);
  const column = (x: number, top: number, bottom: number) => pen.poly([[x - 2.6, bottom], [x + 2.6, bottom], [x + 2.6, top], [x - 2.6, top]]);
  const lower = [-34, -22, -10, 10, 22, 34].map((x) => column(x, 14, 54)).join("");
  const upper = [-36, -26, -8, 0, 8, 26, 36].map((x) => column(x, -40, -12)).join("");
  return [
    pen.engrave(rock, { angle: 35, spacing: 2.6, width: 0.45, outline: 0 }),
    pen.engrave(facade, { angle: 90, spacing: 7, width: 0.3 }),
    pen.solid(pen.poly([[-6, 54], [6, 54], [6, 30], [-6, 30]]), pen.palette.ink),
    pen.engrave(lower, { angle: 90, spacing: 1.5, color: pen.palette.ink, width: 0.4, outline: 0.8 }),
    pen.engrave(pen.poly([[-42, 14], [42, 14], [42, 6], [-42, 6]]), { angle: 0, spacing: 1.6, width: 0.4 }),
    pen.engrave(pen.poly([[-26, 6], [0, -8], [26, 6]]), { angle: 0, spacing: 2, width: 0.4 }),
    pen.engrave(pen.poly([[-42, -12], [42, -12], [42, -18], [-42, -18]]), { angle: 0, spacing: 1.6, width: 0.4 }),
    pen.engrave(upper, { angle: 90, spacing: 1.5, color: pen.palette.ink, width: 0.4, outline: 0.8 }),
    pen.engrave(pen.poly([[-42, -40], [-20, -40], [-20, -48]]), { angle: 0, spacing: 2, width: 0.4 }),
    pen.engrave(pen.poly([[42, -40], [20, -40], [20, -48]]), { angle: 0, spacing: 2, width: 0.4 }),
    pen.engrave(pen.poly([[-12, -40], [12, -40], [0, -54]]), { angle: 0, spacing: 1.8, width: 0.4 }),
    pen.engrave(pen.circle(0, -58, 3.4), { angle: 0, spacing: 1.2, width: 0.4 }),
  ].join("");
};

/** Lebanon: the cedar, its branches spread flat in tiers. */
const lebanon: NationalSymbol = (pen) => {
  const trunk = pen.poly([[-4, 58], [4, 58], [2, -54], [-2, -54]]);
  const tier = (y: number, half: number) => {
    const points: [number, number][] = [];
    for (let i = 0; i <= 12; i += 1) {
      const x = -half + (2 * half * i) / 12;
      points.push([x, y - 7 * Math.sqrt(Math.max(0, 1 - (x / half) ** 2)) - (i % 2) * 1.6]);
    }
    for (let i = 12; i >= 0; i -= 1) {
      const x = -half + (2 * half * i) / 12;
      points.push([x, y + 2.5 + (i % 3 === 0 ? 1.5 : 0)]);
    }
    return pen.smooth(points);
  };
  const tiers = [[40, 56], [22, 49], [4, 41], [-14, 32], [-30, 22]] as const;
  const tip = pen.smooth([[-14, -35], [-7, -46], [0, -62], [7, -46], [14, -35], [0, -33]]);
  return [
    ground(pen, -56, 56, 58),
    pen.engrave(trunk, { angle: 90, spacing: 1.6, color: pen.palette.ink, width: 0.5 }),
    ...tiers.map(([y, half]) => pen.engrave(tier(y, half), { angle: 0, spacing: 2, width: 0.55 })),
    pen.engrave(tip, { angle: 0, spacing: 2, width: 0.55 }),
  ].join("");
};

/** Syria: the Damask rose, in bloom on its stem. */
const syria: NationalSymbol = (pen) => {
  const back = pen.smooth([[-22, -28], [-16, -44], [-2, -52], [14, -48], [24, -34], [10, -30], [-8, -30]]);
  const bud = pen.smooth([[-11, -28], [-9, -40], [1, -45], [10, -39], [9, -28], [0, -24]]);
  const spiral = pen.smooth([[6, -34], [2, -39], [-4, -36], [-3, -30], [3, -29]], false);
  const left = pen.smooth([[-31, -30], [-39, -37], [-34, -45], [-22, -38], [-12, -26], [-6, -8], [-17, -10], [-27, -18]]);
  const right = pen.smooth([[31, -30], [39, -37], [34, -45], [22, -38], [12, -26], [6, -8], [17, -10], [27, -18]]);
  const front = pen.smooth([[-21, -21], [-10, -27], [0, -29], [10, -27], [21, -21], [15, -7], [0, -1], [-15, -7]]);
  const sepals = pen.smooth([[-3, -2], [-12, 4], [-18, 2], [-8, -4]]) + pen.smooth([[3, -2], [12, 4], [18, 2], [8, -4]]);
  const stem = pen.poly(limbPoints([[0, -2, 3.4], [2, 16, 3.2], [4, 36, 3], [4, 60, 2.6]]).map(([x, y]) => [x, y]));
  const leaf = (x: number, y: number, degrees: number) => {
    const points = Array.from({ length: 24 }, (_, i): [number, number] => {
      const t = (2 * Math.PI * i) / 24;
      const [lx, ly] = [16 * Math.cos(t), 6.5 * Math.sin(t) * (1 - 0.35 * Math.cos(t))];
      const a = (degrees * Math.PI) / 180;
      return [x + lx * Math.cos(a) - ly * Math.sin(a), y + lx * Math.sin(a) + ly * Math.cos(a)];
    });
    const a = (degrees * Math.PI) / 180;
    const rib = `M${pen.xy(x - 15 * Math.cos(a), y - 15 * Math.sin(a))}L${pen.xy(x + 15 * Math.cos(a), y + 15 * Math.sin(a))}`;
    return [pen.engrave(pen.smooth(points), { angle: degrees + 60, spacing: 1.8, width: 0.45 }), pen.line(rib, { width: 0.7 })].join("");
  };
  const thorns = [[3, 24, 1], [5, 46, -1]].map(([x, y, side]) => pen.poly([[x, y - 2], [x + 5 * side, y - 3], [x, y + 1]])).join("");
  return [
    pen.engrave(stem, { angle: 80, spacing: 1.5, color: pen.palette.ink, width: 0.5, outline: 0.9 }),
    pen.solid(thorns),
    leaf(-16, 30, 205),
    leaf(22, 42, -20),
    pen.engrave(back, { angle: -30, spacing: 1.5, width: 0.5, color: pen.palette.ink, outline: 1.1 }),
    pen.engrave(bud, { angle: 20, spacing: 2, width: 0.45, outline: 1.1 }),
    pen.line(spiral, { width: 0.9 }),
    pen.engrave(left, { angle: 60, spacing: 2.2, width: 0.45, outline: 1.2 }),
    pen.engrave(right, { angle: -60, spacing: 2.2, width: 0.45, outline: 1.2 }),
    pen.engrave(front, { angle: 0, spacing: 2.8, width: 0.4, outline: 1.3 }),
    pen.engrave(sepals, { angle: 45, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 0.9 }),
  ].join("");
};

/** Iraq: the ziggurat of Ur, its stairs climbing to the shrine. */
const iraq: NationalSymbol = (pen) => {
  const tiers = [
    pen.poly([[-60, 52], [60, 52], [52, 22], [-52, 22]]),
    pen.poly([[-40, 22], [40, 22], [34, -2], [-34, -2]]),
    pen.poly([[-22, -2], [22, -2], [18, -22], [-18, -22]]),
  ];
  const shrine = pen.poly([[-11, -22], [11, -22], [11, -38], [-11, -38]]);
  const stairs = pen.poly([[-9, 52], [9, 52], [4, -2], [-4, -2]]);
  const steps = Array.from({ length: 13 }, (_, i) => {
    const y = 52 - i * 4.2;
    const half = 9 - (i * 5) / 13;
    return `M${pen.xy(-half, y)}L${pen.xy(half, y)}`;
  }).join("");
  const side = (dir: number) => pen.poly([[dir * 44, 52], [dir * 50, 52], [dir * 13, 22], [dir * 9, 22]]);
  const buttresses = [-44, -32, -20, 20, 32, 44].map((x) => `M${pen.xy(x, 50)}L${pen.xy(x * 0.94, 24)}`).join("");
  return [
    ...tiers.map((d) => pen.engrave(d, { angle: 0, spacing: 2.8, width: 0.5 })),
    pen.line(buttresses, { color: pen.palette.accent, width: 0.8 }),
    pen.engrave(side(-1), { angle: 40, spacing: 1.8, width: 0.4, color: pen.palette.ink }),
    pen.engrave(side(1), { angle: -40, spacing: 1.8, width: 0.4, color: pen.palette.ink }),
    pen.solid(stairs, pen.palette.bg),
    pen.line(stairs, { width: 1 }),
    pen.line(steps, { width: 0.7 }),
    pen.engrave(shrine, { angle: 90, spacing: 2, width: 0.5 }),
    pen.solid(pen.poly([[-3, -22], [3, -22], [3, -30], [-3, -30]]), pen.palette.ink),
    ground(pen, -62, 62, 54),
  ].join("");
};

/** Palestine: a branch of olive, with its fruit. */
const palestine: NationalSymbol = (pen) => {
  const branch = quadPoints([-46, 52], [-8, 6], [42, -52], 24);
  const twig = pen.poly(limbPoints(branch.map(([x, y], i) => [x, y, 4 - (i / branch.length) * 2.8] as const)).map(([x, y]) => [x, y]));
  const leaves: string[] = [];
  for (let i = 3; i < branch.length - 1; i += 2) {
    const [x, y] = branch[i];
    const [nx, ny] = branch[i + 1];
    const heading = Math.atan2(ny - y, nx - x);
    const side = i % 4 === 1 ? 1 : -1;
    const a = heading + side * 0.75;
    const length = 21 - i * 0.25;
    const tip: Pt = [x + length * Math.cos(a), y + length * Math.sin(a)];
    const mid: Pt = [(x + tip[0]) / 2, (y + tip[1]) / 2];
    const [px, py] = [-Math.sin(a) * 4, Math.cos(a) * 4];
    const leaf = pen.smooth([[x, y], [mid[0] + px, mid[1] + py], tip, [mid[0] - px, mid[1] - py]]);
    leaves.push(pen.engrave(leaf, { angle: (a * 180) / Math.PI + 70, spacing: 1.7, width: 0.45, outline: 1 }));
    leaves.push(pen.line(`M${pen.xy(x, y)}L${pen.xy(tip[0], tip[1])}`, { width: 0.6 }));
  }
  const olives = [[-12, 18], [-4, 26], [14, -12], [20, -4]].map(([x, y]) => pen.smooth([[x, y - 5], [x + 3.6, y], [x, y + 5], [x - 3.6, y]])).join("");
  return [
    pen.engrave(twig, { angle: 90, spacing: 1.6, color: pen.palette.ink, width: 0.5, outline: 0.9 }),
    ...leaves,
    pen.engrave(olives, { angle: -45, spacing: 1.4, color: pen.palette.ink, width: 0.5, outline: 1 }),
  ].join("");
};

/** Yemen: the mud towers of Shibam, crowded behind the town wall. */
const yemen: NationalSymbol = (pen) => {
  const tower = (x: number, width: number, top: number) => {
    const half = width / 2;
    const body = pen.poly([[x - half, 44], [x + half, 44], [x + half - 1.5, top], [x - half + 1.5, top]]);
    const cap = pen.poly([[x - half + 1.5, top], [x + half - 1.5, top], [x + half - 1.3, top + 6], [x - half + 1.3, top + 6]]);
    const windows: string[] = [];
    for (let y = top + 11; y < 38; y += 8) {
      for (let wx = x - half + 4; wx <= x + half - 5; wx += 6) windows.push(pen.poly([[wx, y], [wx + 2.4, y], [wx + 2.4, y + 3.4], [wx, y + 3.4]]));
    }
    return [pen.engrave(body, { angle: 0, spacing: 2.4, width: 0.45 }), pen.solid(cap, pen.palette.bg), pen.line(cap, { width: 0.9 }), pen.solid(windows.join(""), pen.palette.ink)].join("");
  };
  const wall = pen.poly([[-60, 56], [60, 56], [60, 40], [-60, 40]]);
  const crenels = Array.from({ length: 15 }, (_, i) => pen.poly([[-58 + i * 8, 40], [-54 + i * 8, 40], [-54 + i * 8, 36], [-58 + i * 8, 36]])).join("");
  const gate = `M${pen.xy(-6, 56)}L${pen.xy(-6, 48)}Q${pen.xy(0, 42)} ${pen.xy(6, 48)}L${pen.xy(6, 56)}Z`;
  return [
    tower(-40, 16, -30), tower(-22, 18, -52), tower(-4, 16, -62), tower(14, 20, -46), tower(34, 16, -36), tower(48, 12, -18), tower(-54, 10, -8),
    pen.engrave(wall, { angle: 0, spacing: 1.8, width: 0.45, color: pen.palette.ink }),
    pen.engrave(crenels, { angle: 0, spacing: 1.8, width: 0.45, color: pen.palette.ink, outline: 0.8 }),
    pen.solid(gate, pen.palette.bg),
    pen.line(gate, { width: 1 }),
  ].join("");
};

/** Morocco: the teapot of mint tea, with its long spout. */
const morocco: NationalSymbol = (pen) => {
  const body = pen.smooth([[-16, 52], [-26, 44], [-31, 28], [-26, 12], [-14, 2], [-12, -6], [12, -6], [14, 2], [26, 12], [31, 28], [26, 44], [16, 52]]);
  const foot = pen.poly([[-18, 52], [18, 52], [22, 58], [-22, 58]]);
  const lid = pen.smooth([[-13, -6], [-12, -16], [-6, -26], [0, -28], [6, -26], [12, -16], [13, -6]]);
  const spout = pen.poly(limbPoints([[24, 30, 8], [34, 20, 5.6], [44, 4, 4], [52, -12, 3], [60, -24, 2.2]]).map(([x, y]) => [x, y]));
  const handle = pen.smooth([[-24, 6], [-40, 4], [-46, 18], [-38, 34], [-28, 38]], false);
  const band = Array.from({ length: 10 }, (_, i) => {
    const x = -27 + i * 6;
    return `M${pen.xy(x, 32)}L${pen.xy(x + 3, 26)}L${pen.xy(x + 6, 32)}`;
  }).join("");
  return [
    pen.line(handle, { width: 3.2 }),
    pen.engrave(spout, { angle: 50, spacing: 1.5, width: 0.45, outline: 1.1 }),
    pen.engrave(foot, { angle: 90, spacing: 1.6, color: pen.palette.ink, width: 0.45 }),
    pen.engrave(body, { angle: 70, spacing: 2.4, width: 0.5, outline: 1.3 }),
    pen.line(band, { width: 0.9 }),
    pen.line(`M${pen.xy(-29, 20)}L${pen.xy(29, 20)}M${pen.xy(-29, 36)}L${pen.xy(29, 36)}`, { width: 0.8 }),
    pen.engrave(lid, { angle: 0, spacing: 1.8, width: 0.45, outline: 1.2 }),
    pen.engrave(pen.circle(0, -33, 4), { angle: 0, spacing: 1.4, width: 0.4 }),
    pen.line(`M${pen.xy(0, -37)}L${pen.xy(0, -46)}`, { width: 1.4 }),
  ].join("");
};

/** Algeria: the fennec fox, all ears. */
const algeria: NationalSymbol = (pen) => {
  const ear = (side: number) => pen.smooth([[side * 8, -10], [side * 22, -40], [side * 40, -66], [side * 42, -44], [side * 34, -8]]);
  const inner = (side: number) => pen.smooth([[side * 14, -14], [side * 26, -38], [side * 37, -56], [side * 36, -38], [side * 30, -12]]);
  const head = pen.smooth([[-18, -14], [0, -18], [18, -14], [30, -2], [32, 10], [22, 22], [8, 32], [0, 36], [-8, 32], [-22, 22], [-32, 10], [-30, -2]]);
  const eye = (side: number) => pen.smooth([[side * 5, 6], [side * 11, 1], [side * 18, 3], [side * 13, 9]]);
  const nose = pen.smooth([[-4, 27], [0, 25], [4, 27], [0, 32]]);
  const whiskers = [-1, 1].map((side) => [0, 4, 8].map((dy) => `M${pen.xy(side * 7, 30 + dy * 0.4)}L${pen.xy(side * 40, 24 + dy * 1.4)}`).join("")).join("");
  const chest = pen.smooth([[-24, 24], [-30, 44], [-20, 58], [0, 62], [20, 58], [30, 44], [24, 24]], false);
  return [
    pen.engrave(ear(-1), { angle: -60, spacing: 2.6, width: 0.45 }),
    pen.engrave(ear(1), { angle: 60, spacing: 2.6, width: 0.45 }),
    pen.engrave(inner(-1), { angle: -60, spacing: 1.2, color: pen.palette.ink, width: 0.35, outline: 0 }),
    pen.engrave(inner(1), { angle: 60, spacing: 1.2, color: pen.palette.ink, width: 0.35, outline: 0 }),
    pen.line(chest, { width: 1.1 }),
    pen.engrave(head, { angle: 90, spacing: 3.2, width: 0.4, outline: 1.3 }),
    pen.solid(eye(-1) + eye(1), pen.palette.ink),
    pen.solid(pen.circle(-12, 4, 1) + pen.circle(12, 4, 1), pen.palette.bg),
    pen.solid(nose, pen.palette.ink),
    pen.line(`M${pen.xy(0, 32)}L${pen.xy(0, 35)}M${pen.xy(-5, 37)}Q${pen.xy(0, 39)} ${pen.xy(5, 37)}`, { width: 0.9 }),
    pen.line(whiskers, { color: pen.palette.accent, width: 0.6 }),
  ].join("");
};

/** Tunisia: a studded door of Sidi Bou Said, under its arch. */
const tunisia: NationalSymbol = (pen) => {
  const arch = (half: number, bottom: number, spring: number) =>
    `M${pen.xy(-half, bottom)}L${pen.xy(-half, spring)}A${round(half * pen.k)} ${round(half * pen.k)} 0 0 1 ${pen.xy(half, spring)}L${pen.xy(half, bottom)}Z`;
  const frame = arch(40, 58, -22);
  const door = arch(30, 56, -22);
  const studs: string[] = [];
  for (const side of [-1, 1]) {
    for (let row = 0; row < 7; row += 1) {
      const y = -8 + row * 8;
      const reach = row < 4 ? row : 6 - row;
      for (let c = -reach; c <= reach; c += 1) studs.push(pen.circle(side * 15 + c * 4.5, y + 8, 1.3));
    }
  }
  const fan = Array.from({ length: 9 }, (_, i) => {
    const [x, y] = polar([0, -22], 28, -80 + i * 20);
    return `M${pen.xy(0, -22)}L${pen.xy(x, y)}`;
  }).join("");
  return [
    pen.engrave(frame, { angle: 45, spacing: 2.6, width: 0.45 }),
    pen.engrave(door, { angle: 90, spacing: 2.2, width: 0.45, color: pen.palette.accent, outline: 1.4 }),
    pen.line(`M${pen.xy(-30, -22)}L${pen.xy(30, -22)}M${pen.xy(0, -22)}L${pen.xy(0, 56)}`, { width: 1.2 }),
    pen.line(fan, { width: 0.8 }),
    pen.solid(studs.join("")),
    pen.line(pen.circle(-5, 18, 3) + pen.circle(5, 18, 3), { width: 1 }),
    pen.engrave(pen.poly([[-46, 58], [46, 58], [46, 63], [-46, 63]]), { angle: 0, spacing: 1.6, width: 0.4 }),
  ].join("");
};

/** Libya: the columns of Leptis Magna, still standing. */
const libya: NationalSymbol = (pen) => {
  const column = (x: number, top: number) => {
    const shaft = pen.poly([[x - 4.5, 44], [x + 4.5, 44], [x + 4, top + 5], [x - 4, top + 5]]);
    const capital = pen.poly([[x - 4, top + 5], [x + 4, top + 5], [x + 7, top], [x - 7, top]]);
    return [pen.engrave(shaft, { angle: 90, spacing: 1.8, width: 0.45 }), pen.engrave(capital, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.4 })].join("");
  };
  const entablature = pen.poly([[-56, -30], [26, -30], [30, -38], [22, -44], [-56, -44]]);
  const broken = pen.poly([[34, -8], [40, -12], [44, -6]]);
  return [
    pen.engrave(pen.poly([[-62, 44], [62, 44], [62, 49], [-62, 49]]), { angle: 0, spacing: 1.4, width: 0.4 }),
    pen.engrave(pen.poly([[-66, 49], [66, 49], [66, 55], [-66, 55]]), { angle: 0, spacing: 1.4, width: 0.4 }),
    column(-44, -30), column(-22, -30), column(0, -30), column(22, -30),
    pen.engrave(pen.poly([[39, 44], [48, 44], [47, -8], [44, -6], [40, -12]]), { angle: 90, spacing: 1.8, width: 0.45 }),
    pen.line(broken, { width: 1 }),
    pen.engrave(entablature, { angle: 0, spacing: 2.4, width: 0.45 }),
    pen.line(`M${pen.xy(-56, -37)}L${pen.xy(25, -37)}`, { width: 0.8 }),
    pen.engrave(pen.poly([[54, 44], [62, 44], [60, 38], [55, 39]]), { angle: 30, spacing: 1.6, width: 0.4 }),
  ].join("");
};

/** Sudan: the steep pyramids of Meroë, on the dunes. */
const sudan: NationalSymbol = (pen) => {
  const pyramid = (x: number, half: number, height: number, cut: number) => {
    const base = 46;
    const top = base - height;
    const left = pen.poly([[x - half, base], [x, base + 3], [x, top], [x - cut, top]]);
    const right = pen.poly([[x, base + 3], [x + half, base], [x + cut, top], [x, top]]);
    return [pen.engrave(left, { angle: 0, spacing: 3.2, width: 0.45 }), pen.engrave(right, { angle: -75, spacing: 1.6, color: pen.palette.ink, width: 0.5 })].join("");
  };
  const chapel = pen.poly([[-10, 52], [10, 52], [9, 36], [-9, 36]]);
  return [
    pyramid(40, 13, 56, 1.5),
    pyramid(-40, 12, 52, 2),
    pyramid(22, 14, 72, 1),
    pyramid(-20, 15, 78, 1),
    pyramid(1, 17, 92, 1.2),
    pen.engrave(chapel, { angle: 0, spacing: 1.8, width: 0.45 }),
    pen.solid(pen.poly([[-3, 52], [3, 52], [3, 42], [-3, 42]]), pen.palette.ink),
    ground(pen, -62, 62, 54),
  ].join("");
};

/** By ISO 3166 code, lower case, as design/flag-colours.css names them. */
export const ARAB_STATE_SYMBOLS: Readonly<Record<string, NationalSymbol>> = {
  sa: saudiArabia,
  ae: unitedArabEmirates,
  qa: qatar,
  kw: kuwait,
  bh: bahrain,
  om: oman,
  eg: egypt,
  jo: jordan,
  lb: lebanon,
  sy: syria,
  iq: iraq,
  ps: palestine,
  ye: yemen,
  ma: morocco,
  dz: algeria,
  tn: tunisia,
  ly: libya,
  sd: sudan,
};
