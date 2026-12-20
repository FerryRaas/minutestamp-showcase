import { ground, type NationalSymbol, type Pen } from "@/lib/certificate/themes/designs/national/kit";
import { limbPoints, round } from "@/lib/certificate/themes/engrave";

// Europe's symbols.
// Poland's eagle was set aside as its arms, Wales's dragon as its flag, and
// churches everywhere as places of worship.

type Pt = readonly [number, number];

const limb = (pen: Pen, points: (readonly [number, number, number])[]) => pen.poly(limbPoints(points).map(([x, y]) => [x, y]));

/** An oval petal or leaf from `base` towards `tip`, `width` across at its widest. */
function blade(pen: Pen, base: Pt, tip: Pt, width: number, point = 0.5): string {
  const [dx, dy] = [tip[0] - base[0], tip[1] - base[1]];
  const length = Math.hypot(dx, dy) || 1;
  const [nx, ny] = [-dy / length, dx / length];
  const mid: Pt = [base[0] + dx * point, base[1] + dy * point];
  return pen.smooth([base, [mid[0] + (nx * width) / 2, mid[1] + (ny * width) / 2], tip, [mid[0] - (nx * width) / 2, mid[1] - (ny * width) / 2]]);
}

/** England: a sprig of oak, its lobed leaves and two acorns in their cups. */
const england: NationalSymbol = (pen) => {
  const oakLeaf = (base: Pt, degrees: number, size: number) => {
    const a = (degrees * Math.PI) / 180;
    const along = (t: number, side: number, wide: number): [number, number] => {
      const [x, y] = [base[0] + Math.cos(a) * size * t, base[1] + Math.sin(a) * size * t];
      return [x - Math.sin(a) * side * wide, y + Math.cos(a) * side * wide];
    };
    // Rounded lobes: a lobe's crest and the sinus between, each met by points either side.
    const edge = (side: number) =>
      Array.from({ length: 41 }, (_, i) => {
        const t = 0.04 + i * 0.023;
        // |sin| rounds each lobe and cuts a sharp sinus between; the sides are out of step.
        const lobe = Math.abs(Math.sin(Math.PI * (t * 4.2 + (side > 0 ? 0 : 0.5))));
        return along(t, side, size * (0.07 + 0.27 * lobe) * Math.sin(Math.PI * Math.min(0.97, t + 0.06)) ** 0.6);
      });
    const outline: [number, number][] = [base as [number, number], ...edge(1), along(1, 0, 0), ...edge(-1).reverse()];
    const rib = `M${pen.xy(base[0], base[1])}L${pen.xy(...along(0.97, 0, 0))}`;
    return [pen.engrave(pen.smooth(outline), { angle: degrees + 70, spacing: 2, width: 0.45, outline: 1.1 }), pen.line(rib, { width: 0.8 })].join("");
  };
  const acorn = (x: number, y: number, degrees: number) => {
    const a = (degrees * Math.PI) / 180;
    const at = (dx: number, dy: number): [number, number] => [x + dx * Math.cos(a) - dy * Math.sin(a), y + dx * Math.sin(a) + dy * Math.cos(a)];
    const nut = pen.smooth([at(-6, 0), at(-6, 9), at(0, 17), at(6, 9), at(6, 0)]);
    const cup = pen.smooth([at(-7.5, 2), at(-7, -5), at(0, -8), at(7, -5), at(7.5, 2), at(0, 3)]);
    return [pen.engrave(nut, { angle: degrees + 90, spacing: 1.8, width: 0.45, outline: 1.1 }), pen.engrave(cup, { angle: degrees + 45, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 1 })].join("");
  };
  const twig = limb(pen, [[-8, 60, 4], [-4, 36, 3.6], [0, 12, 3.2], [2, -10, 2.6], [4, -24, 2]]);
  return [
    pen.engrave(twig, { angle: 90, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1 }),
    oakLeaf([2, -8], -110, 52),
    oakLeaf([0, 6], -40, 50),
    oakLeaf([-2, 16], -150, 46),
    pen.line(pen.smooth([[-4, 34], [8, 36], [16, 40]], false) + pen.smooth([[-4, 34], [-14, 38], [-20, 44]], false), { width: 1.4 }),
    acorn(19, 44, -20),
    acorn(-23, 47, 20),
  ].join("");
};

/** Scotland: the thistle, its head spiny and its tuft in flower. */
const scotland: NationalSymbol = (pen) => {
  const head = pen.smooth([[-14, -6], [-16, 6], [-10, 16], [0, 20], [10, 16], [16, 6], [14, -6], [0, -10]]);
  const tuft = Array.from({ length: 15 }, (_, i) => {
    const degrees = -60 + i * (120 / 14);
    const [x, y] = [Math.sin((degrees * Math.PI) / 180) * 30, -8 - Math.cos((degrees * Math.PI) / 180) * 36];
    return `M${pen.xy(x * 0.25, -8)}Q${pen.xy(x * 0.6, -18)} ${pen.xy(x, y)}`;
  }).join("");
  const scales = Array.from({ length: 12 }, (_, i) => {
    const row = Math.floor(i / 4);
    const x = -10 + (i % 4) * 6.6 + (row % 2) * 3;
    const y = -2 + row * 7;
    return `M${pen.xy(x - 3, y)}L${pen.xy(x, y + 4)}L${pen.xy(x + 3, y)}`;
  }).join("");
  const spines = [[-15, 2, -22, -2], [-14, 10, -21, 12], [15, 2, 22, -2], [14, 10, 21, 12], [-8, 18, -12, 24], [8, 18, 12, 24]]
    .map(([x1, y1, x2, y2]) => `M${pen.xy(x1, y1)}L${pen.xy(x2, y2)}`).join("");
  const stem = limb(pen, [[0, 20, 4], [0, 40, 3.6], [1, 60, 3.2]]);
  const leaf = (side: number, y: number) => {
    const points: [number, number][] = [[side * 2, y]];
    for (let i = 1; i <= 5; i += 1) points.push([side * (2 + i * 6), y - 4 - i * 2 + (i % 2) * 6]);
    for (let i = 5; i >= 1; i -= 1) points.push([side * (2 + i * 5.2), y + 2 - i + (i % 2) * 4]);
    return pen.engrave(pen.poly(points), { angle: side * 30, spacing: 1.8, width: 0.45, outline: 1 });
  };
  return [
    pen.engrave(stem, { angle: 90, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1 }),
    leaf(-1, 42),
    leaf(1, 50),
    pen.line(tuft, { color: pen.palette.accent, width: 1.2 }),
    pen.engrave(head, { angle: 45, spacing: 1.6, width: 0.45, color: pen.palette.ink, outline: 1.2 }),
    pen.line(scales, { color: pen.palette.accent, width: 0.8 }),
    pen.line(spines, { width: 1 }),
  ].join("");
};

/** Wales: the daffodil, trumpet and petals, on its stem among its blades. */
const wales: NationalSymbol = (pen) => {
  const centre: Pt = [-4, -22];
  const petals = Array.from({ length: 6 }, (_, i) => {
    const a = ((i * 60 + 30) * Math.PI) / 180;
    return blade(pen, centre, [centre[0] + 32 * Math.cos(a), centre[1] + 32 * Math.sin(a)], 17, 0.55);
  });
  const trumpet = pen.smooth([[-12, -22], [-10, -12], [-6, -4], [6, -4], [10, -12], [12, -22], [0, -26]]);
  const ruff = pen.smooth(Array.from({ length: 13 }, (_, i): [number, number] => [-8 + i * 1.33 + 0 * i, -3 + (i % 2) * 2.4]), false);
  const stem = limb(pen, [[-4, -10, 3], [-2, 20, 3], [2, 60, 3.4]]);
  const leafBlade = (side: number, top: Pt) => limb(pen, [[side * 4, 60, 5], [side * 8, 30, 4.6], [top[0], top[1], 0.6]]);
  return [
    pen.engrave(leafBlade(-1, [-26, -8]), { angle: 70, spacing: 2, width: 0.45, outline: 1 }),
    pen.engrave(leafBlade(1, [30, 4]), { angle: -70, spacing: 2, width: 0.45, outline: 1 }),
    pen.engrave(stem, { angle: 90, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1 }),
    ...petals.map((d, i) => pen.engrave(d, { angle: i * 60, spacing: 2.4, width: 0.45, outline: 1.1 })),
    pen.engrave(trumpet, { angle: 0, spacing: 1.5, width: 0.45, color: pen.palette.ink, outline: 1.2 }),
    pen.line(ruff, { width: 1 }),
  ].join("");
};

/** France: the Eiffel Tower. */
const france: NationalSymbol = (pen) => {
  const side = (s: number): [number, number][] => [[s * 40, 58], [s * 28, 34], [s * 18, 12], [s * 11, -12], [s * 6, -40], [s * 2.5, -62]];
  const outline = pen.smooth([...side(-1), [0, -76], ...side(1).reverse()]);
  const arch = `M${pen.xy(-24, 58)}Q${pen.xy(0, 22)} ${pen.xy(24, 58)}Z`;
  const decks = [[34, 30], [14, 9], [-12, 5.2]].map(([y, half]) => pen.poly([[-half - 3, y - 2], [half + 3, y - 2], [half + 3, y + 2.5], [-half - 3, y + 2.5]])).join("");
  return [
    pen.engrave(outline, { angle: 45, spacing: 2.6, color: pen.palette.ink, width: 0.45, outline: 1.2 }),
    pen.engrave(outline, { angle: -45, spacing: 2.6, color: pen.palette.accent, width: 0.45, outline: 0 }),
    pen.solid(arch, pen.palette.bg),
    pen.line(arch, { width: 1.1 }),
    pen.engrave(decks, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 0.9 }),
    pen.line(`M${pen.xy(0, -76)}L${pen.xy(0, -84)}`, { width: 1.2 }),
    ground(pen, -58, 58, 60),
  ].join("");
};

/** Germany: the Brandenburg Gate, the quadriga above. */
const germany: NationalSymbol = (pen) => {
  const columns = [-44, -30, -12, 12, 30, 44].map((x) => pen.poly([[x - 3.2, 52], [x + 3.2, 52], [x + 3, 0], [x - 3, 0]])).join("");
  const entablature = pen.poly([[-54, 0], [54, 0], [54, -10], [-54, -10]]);
  const attic = pen.poly([[-34, -10], [34, -10], [30, -22], [-30, -22]]);
  const plinth = pen.poly([[-58, 52], [58, 52], [58, 58], [-58, 58]]);
  const quadriga = pen.smooth([[-16, -22], [-14, -30], [-8, -34], [-4, -30], [0, -40], [4, -44], [8, -40], [6, -32], [12, -34], [16, -28], [16, -22]]);
  return [
    pen.engrave(plinth, { angle: 0, spacing: 1.6, width: 0.45 }),
    pen.engrave(columns, { angle: 90, spacing: 1.4, width: 0.45, outline: 1 }),
    pen.engrave(entablature, { angle: 0, spacing: 1.6, width: 0.45, color: pen.palette.ink }),
    pen.engrave(attic, { angle: 0, spacing: 2.2, width: 0.45 }),
    pen.engrave(quadriga, { angle: 45, spacing: 1.2, width: 0.45, color: pen.palette.ink, outline: 1 }),
  ].join("");
};

/** Italy: the Colosseum, its arches in tiers, one side fallen. */
const italy: NationalSymbol = (pen) => {
  const wall = pen.poly([[-62, 52], [62, 52], [62, -8], [40, -8], [40, -24], [22, -24], [22, -36], [-62, -36]]);
  const arches: string[] = [];
  const tiers: [number, number, number][] = [[52, 32, 62], [28, 10, 62], [6, -12, 40]];
  for (const [bottom, spring, reach] of tiers) {
    for (let x = -56; x <= reach - 8; x += 13) {
      arches.push(`M${pen.xy(x, bottom - 2)}L${pen.xy(x, spring)}A${round(4.5 * pen.k)} ${round(4.5 * pen.k)} 0 0 1 ${pen.xy(x + 9, spring)}L${pen.xy(x + 9, bottom - 2)}Z`);
    }
  }
  const ledges = [30, 8, -14].map((y) => `M${pen.xy(-62, y)}L${pen.xy(y === -14 ? 22 : 62, y)}`).join("");
  return [
    pen.engrave(wall, { angle: 0, spacing: 2.2, width: 0.45 }),
    pen.solid(arches.join(""), pen.palette.bg),
    pen.line(arches.join(""), { width: 0.9 }),
    pen.line(ledges, { width: 1.1 }),
    ground(pen, -64, 64, 56),
  ].join("");
};

/** Spain: a windmill of La Mancha, its sails turned to the wind. */
const spain: NationalSymbol = (pen) => {
  const tower = pen.poly([[-16, 56], [16, 56], [12, -10], [-12, -10]]);
  const cap = pen.smooth([[-14, -10], [-10, -22], [0, -28], [10, -22], [14, -10]]);
  const hub: Pt = [0, -18];
  const sails = [30, 120, 210, 300].map((degrees) => {
    const a = (degrees * Math.PI) / 180;
    const [ux, uy] = [Math.cos(a), Math.sin(a)];
    const [nx, ny] = [-uy, ux];
    const p = (along: number, across: number): [number, number] => [hub[0] + ux * along + nx * across, hub[1] + uy * along + ny * across];
    const frame = pen.poly([p(10, 0), p(54, 0), p(54, 10), p(10, 10)]);
    const lattice = [18, 26, 34, 42, 50].map((t) => `M${pen.xy(...p(t, 0))}L${pen.xy(...p(t, 10))}`).join("") + `M${pen.xy(...p(10, 5))}L${pen.xy(...p(54, 5))}`;
    const spar = `M${pen.xy(...hub)}L${pen.xy(...p(56, 0))}`;
    return [pen.line(spar, { width: 1.6 }), pen.line(frame + lattice, { width: 0.8 })].join("");
  });
  const door = `M${pen.xy(-5, 56)}L${pen.xy(-5, 44)}Q${pen.xy(0, 38)} ${pen.xy(5, 44)}L${pen.xy(5, 56)}Z`;
  return [
    ground(pen, -60, 60, 56),
    pen.engrave(tower, { angle: 0, spacing: 3.6, width: 0.35 }),
    pen.solid(door),
    pen.solid(pen.poly([[-3, 16], [3, 16], [3, 22], [-3, 22]])),
    pen.engrave(cap, { angle: 90, spacing: 1.6, width: 0.45, color: pen.palette.ink, outline: 1.1 }),
    ...sails,
    pen.engrave(pen.circle(hub[0], hub[1], 3), { angle: 0, spacing: 1, width: 0.4 }),
  ].join("");
};

/** Portugal: the Tower of Belém, over the water. */
const portugal: NationalSymbol = (pen) => {
  const bastion = pen.poly([[-46, 48], [46, 48], [46, 20], [-46, 20]]);
  const tower = pen.poly([[-18, 20], [18, 20], [18, -44], [-18, -44]]);
  const crenels = (left: number, right: number, y: number) =>
    Array.from({ length: Math.floor((right - left) / 6) }, (_, i) => pen.poly([[left + i * 6, y], [left + i * 6 + 3.4, y], [left + i * 6 + 3.4, y - 4], [left + i * 6, y - 4]])).join("");
  const turret = (x: number, y: number) => pen.smooth([[x - 3.5, y], [x - 3.5, y - 6], [x, y - 11], [x + 3.5, y - 6], [x + 3.5, y]]);
  const windows = [
    `M${pen.xy(-6, 4)}L${pen.xy(-6, -6)}Q${pen.xy(0, -12)} ${pen.xy(6, -6)}L${pen.xy(6, 4)}Z`,
    `M${pen.xy(-4, -22)}L${pen.xy(-4, -30)}Q${pen.xy(0, -34)} ${pen.xy(4, -30)}L${pen.xy(4, -22)}Z`,
    ...[-34, -22, 22, 34].map((x) => `M${pen.xy(x - 3, 40)}L${pen.xy(x - 3, 32)}Q${pen.xy(x, 29)} ${pen.xy(x + 3, 32)}L${pen.xy(x + 3, 40)}Z`),
  ].join("");
  const balcony = pen.poly([[-10, 6], [10, 6], [8, 10], [-8, 10]]);
  const waves = [52, 57, 62].map((y) => pen.smooth(Array.from({ length: 10 }, (_, j): [number, number] => [-60 + j * 13.3, y + (j % 2 === 0 ? 0 : 2.2)]), false)).join("");
  return [
    pen.line(waves, { color: pen.palette.accent, width: 1 }),
    pen.engrave(bastion, { angle: 0, spacing: 2.4, width: 0.45 }),
    pen.engrave(crenels(-46, 46, 20), { angle: 0, spacing: 1.4, width: 0.45, outline: 0.8 }),
    pen.engrave(tower, { angle: 0, spacing: 2.4, width: 0.45 }),
    pen.engrave(crenels(-18, 18, -44), { angle: 0, spacing: 1.4, width: 0.45, outline: 0.8 }),
    pen.engrave([turret(-18, -44), turret(18, -44), turret(-46, 20), turret(46, 20)].join(""), { angle: 90, spacing: 1.2, color: pen.palette.ink, width: 0.4, outline: 0.9 }),
    pen.solid(windows),
    pen.engrave(balcony, { angle: 90, spacing: 1.2, color: pen.palette.ink, width: 0.4, outline: 0.8 }),
  ].join("");
};

/** The Netherlands: three tulips. */
const netherlands: NationalSymbol = (pen) => {
  const tulip = (x: number, top: number, tilt: number) => {
    const at = (dx: number, dy: number): [number, number] => [x + dx + dy * tilt * -0.3, top + dy];
    const cup = pen.smooth([at(-12, 4), at(-13, 18), at(-6, 26), at(6, 26), at(13, 18), at(12, 4), at(6, 12), at(0, 2), at(-6, 12)]);
    const front = pen.smooth([at(-5, 10), at(-6, 20), at(0, 26), at(6, 20), at(5, 10), at(0, 4)]);
    return [pen.engrave(cup, { angle: 80, spacing: 2, width: 0.45, outline: 1.1 }), pen.engrave(front, { angle: 100, spacing: 1.5, color: pen.palette.ink, width: 0.45, outline: 1 })].join("");
  };
  const stems = [
    pen.smooth([[-24, -16], [-22, 20], [-10, 58]], false),
    pen.smooth([[2, -34], [2, 10], [0, 58]], false),
    pen.smooth([[26, -8], [22, 24], [10, 58]], false),
  ].join("");
  const leaves = [
    limb(pen, [[-6, 58, 6], [-24, 34, 6], [-36, 12, 0.6]]),
    limb(pen, [[6, 58, 6], [26, 36, 6], [40, 20, 0.6]]),
  ];
  return [
    pen.line(stems, { width: 2 }),
    ...leaves.map((d, i) => pen.engrave(d, { angle: i === 0 ? 50 : -50, spacing: 1.8, width: 0.45, outline: 1.1 })),
    tulip(-24, -40, 1),
    tulip(26, -32, -1),
    tulip(2, -60, 0),
  ].join("");
};

/** Belgium: the Atomium, nine spheres joined as one crystal. */
const belgium: NationalSymbol = (pen) => {
  const project = ([x, y, z]: [number, number, number]): [number, number] => {
    // A cube stood on a corner and turned, seen a little from below.
    const [a, b] = [Math.PI / 4, Math.atan(Math.SQRT1_2)];
    const x1 = x * Math.cos(a) - z * Math.sin(a);
    const z1 = x * Math.sin(a) + z * Math.cos(a);
    const y1 = y * Math.cos(b) - z1 * Math.sin(b);
    return [x1 * 30, -10 - y1 * 30];
  };
  const corners: [number, number, number][] = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) corners.push([x, y, z]);
  const points = corners.map(project);
  const centre = project([0, 0, 0]);
  const edges: string[] = [];
  corners.forEach((p, i) => corners.forEach((q, j) => {
    if (j > i && p.filter((v, k) => v !== q[k]).length === 1) edges.push(`M${pen.xy(...points[i])}L${pen.xy(...points[j])}`);
  }));
  const spokes = points.map((p) => `M${pen.xy(...centre)}L${pen.xy(...p)}`).join("");
  const lowest = points.reduce((low, p) => (p[1] > low[1] ? p : low));
  const legs = [-1, 0, 1].map((s) => `M${pen.xy(...lowest)}L${pen.xy(lowest[0] + s * 18, 60)}`).join("");
  const order = [...points.map((p, i) => ({ p, i })), { p: centre, i: -1 }].sort((m, n) => m.p[1] - n.p[1]);
  return [
    pen.line(legs, { width: 2.2 }),
    pen.line(edges.join("") + spokes, { width: 2.2 }),
    pen.line(edges.join("") + spokes, { color: pen.palette.bg, width: 0.8 }),
    ...order.map(({ p }) => pen.engrave(pen.circle(p[0], p[1], 7.5), { angle: -35, spacing: 1.4, width: 0.45, outline: 1.1 })),
    ground(pen, -40, 40, 60),
  ].join("");
};

/** Switzerland: the Matterhorn, its snows above the pasture. */
const switzerland: NationalSymbol = (pen) => {
  const peak = pen.poly([[-60, 50], [-30, 14], [-14, -6], [-6, -40], [4, -64], [10, -60], [16, -30], [34, 0], [60, 50]]);
  const shadow = pen.poly([[4, -64], [10, -60], [16, -30], [34, 0], [60, 50], [8, 50], [2, 0]]);
  const snow = pen.poly([[-6, -40], [4, -64], [10, -60], [16, -30], [10, -34], [6, -26], [0, -34], [-6, -24]]);
  const hills = pen.smooth([[-64, 50], [-40, 42], [-16, 46], [10, 40], [36, 46], [64, 42], [64, 58], [-64, 58]]);
  return [
    pen.engrave(peak, { angle: 30, spacing: 2.6, width: 0.45, outline: 1.2 }),
    pen.engrave(shadow, { angle: -60, spacing: 1.5, color: pen.palette.ink, width: 0.5, outline: 0 }),
    pen.solid(snow, pen.palette.bg),
    pen.line(snow, { width: 1 }),
    pen.line(peak, { width: 1.2 }),
    pen.engrave(hills, { angle: 0, spacing: 2, width: 0.45, outline: 1.1 }),
  ].join("");
};

/** Austria: the edelweiss, its woolly star of bracts. */
const austria: NationalSymbol = (pen) => {
  const centre: Pt = [0, -14];
  const bracts = Array.from({ length: 9 }, (_, i) => {
    const a = ((i * 40 - 90) * Math.PI) / 180;
    const length = 30 + (i % 2) * 6;
    return blade(pen, centre, [centre[0] + length * Math.cos(a), centre[1] + length * Math.sin(a)], 13, 0.55);
  });
  const florets = [[0, -14], [-6, -18], [6, -18], [-6, -10], [6, -10], [0, -22], [0, -6]].map(([x, y]) => pen.circle(x, y, 3.4)).join("");
  const stem = limb(pen, [[0, -2, 3], [2, 30, 2.8], [0, 60, 2.6]]);
  return [
    pen.engrave(stem, { angle: 90, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.engrave(blade(pen, [1, 34], [-24, 22], 9) + blade(pen, [1, 44], [24, 36], 9), { angle: 30, spacing: 1.8, width: 0.45, outline: 1 }),
    ...bracts.map((d) => pen.engrave(d, { angle: 90, spacing: 3.4, width: 0.4, outline: 1.1 })),
    pen.engrave(florets, { angle: 45, spacing: 1.1, color: pen.palette.ink, width: 0.4, outline: 0.9 }),
  ].join("");
};

/** Greece: the Parthenon, on its steps. */
const greece: NationalSymbol = (pen) => {
  const steps = [0, 1, 2].map((i) => pen.poly([[-62 + i * 3, 56 - i * 5], [62 - i * 3, 56 - i * 5], [62 - i * 3, 51 - i * 5], [-62 + i * 3, 51 - i * 5]])).join("");
  const columns = Array.from({ length: 8 }, (_, i) => {
    const x = -49 + i * 14;
    return pen.poly([[x - 4, 41], [x + 4, 41], [x + 3.4, -4], [x - 3.4, -4]]);
  }).join("");
  const capitals = Array.from({ length: 8 }, (_, i) => {
    const x = -49 + i * 14;
    return pen.poly([[x - 5.4, -4], [x + 5.4, -4], [x + 5.4, -8], [x - 5.4, -8]]);
  }).join("");
  const entablature = pen.poly([[-58, -8], [58, -8], [58, -20], [-58, -20]]);
  const pediment = pen.poly([[-60, -20], [60, -20], [0, -40]]);
  return [
    pen.engrave(steps, { angle: 0, spacing: 1.6, width: 0.45, outline: 0.9 }),
    pen.engrave(columns, { angle: 90, spacing: 1.6, width: 0.45, outline: 1 }),
    pen.engrave(capitals, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.4, outline: 0.8 }),
    pen.engrave(entablature, { angle: 0, spacing: 2, width: 0.45 }),
    pen.line(`M${pen.xy(-58, -14)}L${pen.xy(58, -14)}`, { width: 0.8 }),
    pen.engrave(pediment, { angle: 90, spacing: 2.2, width: 0.45 }),
  ].join("");
};

/** Sweden: a Dala horse, carved and painted. */
const sweden: NationalSymbol = (pen) => {
  const horse = pen.poly([
    [-34, -26], [-40, -22], [-46, -8], [-42, -4], [-36, -12], [-30, -12], [-24, 0], [-24, 18], [-18, 18], [-18, 50], [-8, 50], [-8, 20],
    [16, 20], [16, 50], [26, 50], [26, 18], [34, 14], [38, 0], [34, -8], [22, -10], [-12, -10], [-18, -30], [-24, -40], [-30, -38],
  ]);
  const saddle = pen.smooth([[-10, -6], [-4, 8], [8, 12], [20, 6], [22, -6]]);
  const curls = [[-2, 2], [8, 6], [16, 2]].map(([x, y]) => pen.smooth([[x - 4, y], [x, y - 4], [x + 3, y], [x, y + 3], [x - 1, y]], false)).join("");
  const mane = Array.from({ length: 5 }, (_, i) => `M${pen.xy(-26 + i * 2.4, -38 + i * 5)}L${pen.xy(-20 + i * 2.4, -34 + i * 5)}`).join("");
  const plinth = pen.poly([[-24, 50], [30, 50], [30, 58], [-24, 58]]);
  return [
    pen.engrave(plinth, { angle: 0, spacing: 1.6, color: pen.palette.ink, width: 0.45, outline: 1 }),
    pen.engrave(horse, { angle: 45, spacing: 2.6, width: 0.45, outline: 1.3 }),
    pen.engrave(saddle, { angle: 0, spacing: 1.4, color: pen.palette.ink, width: 0.4, outline: 1 }),
    pen.line(curls, { color: pen.palette.bg, width: 1 }),
    pen.line(mane, { width: 1.1 }),
    pen.solid(pen.circle(-35, -20, 1.6), pen.palette.ink),
  ].join("");
};

/** Norway: a Viking ship, its sail full and its prow curled. */
const norway: NationalSymbol = (pen) => {
  const hull = pen.smooth([[-50, -2], [-44, 18], [-24, 28], [24, 28], [44, 18], [50, -2], [42, 8], [0, 14], [-42, 8]]);
  const prow = pen.smooth([[44, 14], [52, 2], [56, -14], [52, -22], [46, -18], [50, -12]], false);
  const stern = pen.smooth([[-44, 14], [-52, 2], [-56, -12], [-52, -18]], false);
  const mast = `M${pen.xy(0, 14)}L${pen.xy(0, -64)}`;
  const sail = pen.smooth([[-30, -56], [30, -56], [34, -30], [30, -4], [-30, -4], [-34, -30]]);
  const stripes = [-20, -8, 4, 16].map((x) => pen.poly([[x, -56], [x + 6, -56], [x + 6.8, -4], [x + 0.8, -4]])).join("");
  const shields = Array.from({ length: 7 }, (_, i) => pen.circle(-30 + i * 10, 12, 4)).join("");
  const oars = Array.from({ length: 6 }, (_, i) => `M${pen.xy(-26 + i * 10, 20)}L${pen.xy(-34 + i * 10, 40)}`).join("");
  const waves = [40, 46, 52].map((y) => pen.smooth(Array.from({ length: 10 }, (_, j): [number, number] => [-60 + j * 13.3, y + (j % 2 === 0 ? 0 : 2.4)]), false)).join("");
  return [
    pen.line(waves, { color: pen.palette.accent, width: 1 }),
    pen.line(oars, { width: 1.1 }),
    pen.line(mast, { width: 2 }),
    pen.engrave(sail, { angle: 90, spacing: 3.4, width: 0.4, outline: 1.2 }),
    pen.engrave(stripes, { angle: 45, spacing: 1.3, color: pen.palette.ink, width: 0.45, outline: 0 }),
    pen.engrave(hull, { angle: 0, spacing: 2, width: 0.45, outline: 1.3 }),
    pen.line(prow + stern, { width: 2.2 }),
    pen.engrave(shields, { angle: 45, spacing: 1.2, color: pen.palette.ink, width: 0.4, outline: 0.9 }),
  ].join("");
};

/** Denmark: the Little Mermaid on her rock. */
const denmark: NationalSymbol = (pen) => {
  const rock = pen.smooth([[-50, 58], [-44, 34], [-24, 22], [4, 20], [30, 26], [48, 40], [54, 58]]);
  const tail = pen.smooth([[-8, 12], [8, 18], [26, 20], [40, 16], [48, 8], [46, 14], [36, 24], [16, 28], [-4, 26], [-14, 20]]);
  const fin = pen.smooth([[46, 10], [56, 2], [58, 10], [52, 16], [58, 22], [50, 22], [46, 14]]);
  const body = pen.smooth([[-16, 18], [-20, 2], [-16, -14], [-10, -24], [-2, -26], [2, -18], [0, -4], [-2, 12], [-6, 20]]);
  const head = pen.circle(-4, -34, 7);
  const hair = pen.smooth([[-11, -36], [-8, -42], [0, -42], [3, -34], [2, -24], [-2, -22], [-4, -30], [-9, -28]]);
  const arm = pen.smooth([[-14, -12], [-22, 0], [-26, 14], [-24, 20]], false);
  return [
    pen.engrave(rock, { angle: 20, spacing: 2, width: 0.45, color: pen.palette.ink, outline: 1.2 }),
    pen.engrave(tail, { angle: 60, spacing: 1.6, width: 0.45, outline: 1.1 }),
    pen.engrave(fin, { angle: 0, spacing: 1.4, width: 0.45, outline: 1 }),
    pen.engrave(body, { angle: 80, spacing: 2.4, width: 0.4, outline: 1.2 }),
    pen.line(arm, { width: 2.4 }),
    pen.engrave(head, { angle: 0, spacing: 3, width: 0.3, outline: 1.1 }),
    pen.engrave(hair, { angle: 70, spacing: 1.2, color: pen.palette.ink, width: 0.45, outline: 0.9 }),
    ground(pen, -58, 58, 58),
  ].join("");
};

/** Finland: a reindeer, its antlers branched. */
const finland: NationalSymbol = (pen) => {
  const body = pen.smooth([
    [-30, -14], [-34, -4], [-30, 8], [-26, 18], [-6, 22], [16, 22], [30, 18], [38, 8], [38, -4], [30, -10], [6, -12], [-14, -14], [-22, -22],
  ]);
  const head = pen.smooth([[-22, -24], [-30, -26], [-40, -22], [-48, -14], [-47, -9], [-38, -9], [-30, -14], [-24, -16]]);
  const leg = (x: number, bend: number) => limb(pen, [[x, 16, 6], [x + bend, 32, 3.6], [x, 42, 3.2], [x, 54, 3.4]]);
  const antler = (dx: number) => {
    const main = pen.smooth([[-30 + dx, -26], [-28 + dx, -40], [-20 + dx, -54], [-8 + dx, -62], [4 + dx, -64]], false);
    const tines = [[-28, -40, -38, -48], [-22, -50, -26, -62], [-12, -58, -12, -70], [-2, -62, 4, -72], [-29, -32, -38, -36]]
      .map(([x1, y1, x2, y2]) => `M${pen.xy(x1 + dx, y1)}L${pen.xy(x2 + dx, y2)}`).join("");
    return pen.line(main + tines, { width: 2 });
  };
  const beard = pen.smooth([[-32, -12], [-30, -2], [-26, -12]], false);
  return [
    ground(pen, -58, 58, 56),
    antler(6),
    pen.engrave(leg(-18, -1.5) + leg(28, 2), { angle: 90, spacing: 1.3, color: pen.palette.ink, width: 0.5, outline: 0.9 }),
    pen.engrave(body, { angle: 20, spacing: 3.4, width: 0.45, outline: 1.3 }),
    pen.engrave(leg(-26, -1.5) + leg(20, 2), { angle: 90, spacing: 1.3, color: pen.palette.ink, width: 0.5, outline: 0.9 }),
    pen.engrave(head, { angle: 20, spacing: 3.4, width: 0.45, outline: 1.3 }),
    pen.line(beard, { width: 1.4 }),
    antler(0),
    pen.solid(pen.circle(-38, -18, 1.4)),
    pen.solid(pen.smooth([[-49, -13], [-46, -15], [-45, -11]])),
  ].join("");
};

/** Poland: a white stork on its long legs. */
const poland: NationalSymbol = (pen) => {
  const body = pen.smooth([[-24, -8], [-10, -16], [12, -14], [30, -4], [40, 6], [30, 10], [8, 10], [-12, 6], [-24, 0]]);
  const wing = pen.smooth([[-6, -10], [12, -10], [30, -2], [42, 8], [26, 8], [4, 4], [-8, 0]]);
  const neck = limb(pen, [[-20, -6, 8], [-28, -22, 6], [-26, -38, 5], [-22, -46, 6]]);
  const head = pen.circle(-22, -48, 5);
  const beak = pen.poly([[-26, -47], [-48, -40], [-26, -44.5]]);
  const legs = `M${pen.xy(-2, 10)}L${pen.xy(-4, 32)}L${pen.xy(-2, 56)}M${pen.xy(6, 10)}L${pen.xy(10, 32)}L${pen.xy(14, 56)}`;
  const feet = `M${pen.xy(-8, 56)}L${pen.xy(4, 56)}M${pen.xy(8, 56)}L${pen.xy(20, 56)}`;
  return [
    pen.line(legs, { color: pen.palette.accent, width: 2 }),
    pen.line(feet, { color: pen.palette.accent, width: 1.4 }),
    pen.engrave(body, { angle: 10, spacing: 4, width: 0.35, outline: 1.2 }),
    pen.engrave(wing, { angle: 20, spacing: 1.3, color: pen.palette.ink, width: 0.55, outline: 1.1 }),
    pen.engrave(neck, { angle: 80, spacing: 4, width: 0.35, outline: 1.1 }),
    pen.engrave(head, { angle: 0, spacing: 4, width: 0.3, outline: 1.1 }),
    pen.engrave(beak, { angle: 15, spacing: 1.1, color: pen.palette.accent, width: 0.5, outline: 1 }),
    pen.solid(pen.circle(-21, -49, 1.1)),
    ground(pen, -30, 40, 58),
  ].join("");
};

/** Ukraine: the sunflower, its seeds in their spiral. */
const ukraine: NationalSymbol = (pen) => {
  const centre: Pt = [0, -18];
  const petals = Array.from({ length: 18 }, (_, i) => {
    const a = (i * 20 * Math.PI) / 180;
    return blade(pen, [centre[0] + 18 * Math.cos(a), centre[1] + 18 * Math.sin(a)], [centre[0] + 40 * Math.cos(a), centre[1] + 40 * Math.sin(a)], 9, 0.45);
  });
  const golden = Math.PI * (3 - Math.sqrt(5));
  const seeds = Array.from({ length: 70 }, (_, i) => {
    const r = 1.9 * Math.sqrt(i);
    const a = i * golden;
    return pen.circle(centre[0] + r * Math.cos(a), centre[1] + r * Math.sin(a), 0.9);
  }).join("");
  const stem = limb(pen, [[0, 2, 4.4], [2, 30, 4], [0, 60, 3.6]]);
  const leaf = (side: number) => {
    const points: [number, number][] = [[side * 2, 36], [side * 20, 26], [side * 36, 30], [side * 30, 42], [side * 10, 44]];
    return pen.engrave(pen.smooth(points), { angle: side * 40, spacing: 1.8, width: 0.45, outline: 1.1 });
  };
  return [
    pen.engrave(stem, { angle: 90, spacing: 1.4, color: pen.palette.ink, width: 0.45, outline: 1 }),
    leaf(-1),
    leaf(1),
    ...petals.map((d, i) => pen.engrave(d, { angle: i * 20 + 90, spacing: 2.2, width: 0.45, outline: 1 })),
    pen.engrave(pen.circle(centre[0], centre[1], 18), { angle: 45, spacing: 1.6, color: pen.palette.ink, width: 0.35, outline: 1.2 }),
    pen.solid(seeds, pen.palette.accent),
  ].join("");
};

/** Russia: matryoshka dolls, one inside another. */
const russia: NationalSymbol = (pen) => {
  const doll = (x: number, base: number, h: number) => {
    const s = h / 100;
    const at = (dx: number, dy: number): [number, number] => [x + dx * s, base - dy * s];
    const body = pen.smooth([at(-26, 0), at(-32, 28), at(-26, 52), at(-22, 64), at(-26, 80), at(-18, 96), at(0, 100), at(18, 96), at(26, 80), at(22, 64), at(26, 52), at(32, 28), at(26, 0)]);
    const face = pen.circle(x, base - 78 * s, 11 * s);
    const scarf = pen.smooth([at(-22, 64), at(-16, 58), at(0, 56), at(16, 58), at(22, 64)], false);
    const apron = pen.smooth([at(-18, 8), at(-22, 30), at(-14, 50), at(0, 54), at(14, 50), at(22, 30), at(18, 8)]);
    const flower = [0, 72, 144, 216, 288].map((d) => {
      const a = (d * Math.PI) / 180;
      return pen.circle(x + 6 * s * Math.cos(a), base - 30 * s + 6 * s * Math.sin(a), 4 * s);
    }).join("");
    return [
      pen.engrave(body, { angle: 60, spacing: 1.6, color: pen.palette.ink, width: 0.45, outline: 1.2 }),
      pen.engrave(apron, { angle: 0, spacing: 4, width: 0.35, outline: 1 }),
      pen.engrave(face, { angle: 0, spacing: 6, width: 0.2, outline: 1 }),
      pen.line(scarf, { width: 1 }),
      pen.solid(flower, pen.palette.accent),
      pen.solid(pen.circle(x - 3.5 * s, base - 80 * s, 1.2 * s) + pen.circle(x + 3.5 * s, base - 80 * s, 1.2 * s)),
    ].join("");
  };
  // In a row by size, the smallest behind, as a set stands on a shelf.
  return [doll(46, 56, 50), doll(20, 57, 76), doll(-22, 58, 104), ground(pen, -60, 60, 58)].join("");
};

/** Türkiye: balloons over the fairy chimneys of Cappadocia. */
const turkiye: NationalSymbol = (pen) => {
  const chimney = (x: number, h: number, w: number) => {
    const cone = pen.smooth([[x - w, 56], [x - w * 0.6, 56 - h * 0.5], [x - w * 0.3, 56 - h], [x + w * 0.3, 56 - h], [x + w * 0.6, 56 - h * 0.5], [x + w, 56]]);
    const cap = pen.smooth([[x - w * 0.55, 56 - h], [x - w * 0.5, 56 - h - 7], [x, 56 - h - 10], [x + w * 0.5, 56 - h - 7], [x + w * 0.55, 56 - h]]);
    return [pen.engrave(cone, { angle: 80, spacing: 2, width: 0.45, outline: 1.1 }), pen.engrave(cap, { angle: 20, spacing: 1.3, color: pen.palette.ink, width: 0.45, outline: 1 })].join("");
  };
  const balloon = (x: number, y: number, r: number) => {
    const envelope = pen.smooth([[x - r, y], [x - r * 0.8, y - r * 0.8], [x, y - r * 1.1], [x + r * 0.8, y - r * 0.8], [x + r, y], [x + r * 0.4, y + r * 0.9], [x - r * 0.4, y + r * 0.9]]);
    const gores = [-0.5, 0, 0.5].map((f) => `M${pen.xy(x + f * r * 0.8, y + r * 0.85)}Q${pen.xy(x + f * r * 1.5, y - r * 0.2)} ${pen.xy(x, y - r * 1.08)}`).join("");
    const basket = pen.poly([[x - r * 0.22, y + r * 1.25], [x + r * 0.22, y + r * 1.25], [x + r * 0.22, y + r * 1.5], [x - r * 0.22, y + r * 1.5]]);
    const ropes = `M${pen.xy(x - r * 0.38, y + r * 0.88)}L${pen.xy(x - r * 0.22, y + r * 1.25)}M${pen.xy(x + r * 0.38, y + r * 0.88)}L${pen.xy(x + r * 0.22, y + r * 1.25)}`;
    return [pen.engrave(envelope, { angle: 90, spacing: 2.2, width: 0.45, outline: 1.1 }), pen.line(gores + ropes, { width: 0.8 }), pen.solid(basket)].join("");
  };
  return [
    balloon(-28, -44, 14), balloon(20, -56, 11), balloon(38, -24, 8),
    chimney(-38, 34, 12), chimney(-12, 50, 14), chimney(18, 40, 12), chimney(42, 26, 10),
    ground(pen, -60, 60, 58),
  ].join("");
};

export const EUROPE_SYMBOLS: Readonly<Record<string, NationalSymbol>> = {
  "gb-eng": england,
  "gb-sct": scotland,
  "gb-wls": wales,
  fr: france,
  de: germany,
  it: italy,
  es: spain,
  pt: portugal,
  nl: netherlands,
  be: belgium,
  ch: switzerland,
  at: austria,
  gr: greece,
  se: sweden,
  no: norway,
  dk: denmark,
  fi: finland,
  pl: poland,
  ua: ukraine,
  ru: russia,
  tr: turkiye,
};
