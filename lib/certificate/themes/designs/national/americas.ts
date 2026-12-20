import { ground, type NationalSymbol } from "@/lib/certificate/themes/designs/national/kit";
import { limbPoints } from "@/lib/certificate/themes/engrave";

// The Americas' symbols.
// The eagle was set aside for the United States and Mexico, being on their
// arms and seals, Christ the Redeemer for Brazil as a religious statue, and Argentina's
// sun as the flag's.

/** The United States: the Statue of Liberty, her torch raised. */
const unitedStates: NationalSymbol = (pen) => {
  const pedestal = pen.poly([[-18, 58], [18, 58], [15, 48], [12, 46], [12, 30], [-12, 30], [-12, 46], [-15, 48]]);
  const robe = pen.smooth([[-11, 30], [-13, 10], [-12, -8], [-9, -24], [-4, -30], [4, -30], [8, -22], [10, -6], [12, 12], [11, 30]]);
  const folds = [-7, -3, 1, 5].map((x) => pen.smooth([[x, -22], [x - 1, 0], [x + 1, 16], [x, 29]], false)).join("");
  const arm = pen.poly(limbPoints([[4, -26, 5], [7, -44, 4], [9, -58, 3.4]]).map(([x, y]) => [x, y]));
  const torch = pen.poly([[6.5, -58], [11.5, -58], [10.5, -63], [7.5, -63]]);
  const flame = pen.smooth([[9, -76], [12, -70], [11.5, -65], [9, -63], [6.5, -65], [6, -70]]);
  const tablet = pen.poly([[-19, -14], [-11, -18], [-7, -2], [-15, 2]]);
  const head = pen.circle(-2, -36, 5.4);
  const rays = Array.from({ length: 7 }, (_, i) => {
    const a = ((-150 + i * 20) * Math.PI) / 180;
    return pen.poly([[-2 + 5 * Math.cos(a - 0.12), -38 + 5 * Math.sin(a - 0.12)], [-2 + 12 * Math.cos(a), -38 + 12 * Math.sin(a)], [-2 + 5 * Math.cos(a + 0.12), -38 + 5 * Math.sin(a + 0.12)]]);
  }).join("");
  return [
    ground(pen, -52, 52, 58),
    pen.engrave(pedestal, { angle: 0, spacing: 2.4, width: 0.45 }),
    pen.solid(rays, pen.palette.ink),
    pen.engrave(arm, { angle: 80, spacing: 1.6, width: 0.45, outline: 1 }),
    pen.engrave(robe, { angle: 90, spacing: 2.6, width: 0.45, outline: 1.2 }),
    pen.line(folds, { color: pen.palette.ink, width: 0.7 }),
    pen.engrave(tablet, { angle: 0, spacing: 1.6, width: 0.45, color: pen.palette.ink, outline: 1 }),
    pen.engrave(head, { angle: -45, spacing: 1.6, width: 0.4, outline: 1.1 }),
    pen.engrave(torch, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.4, outline: 0.9 }),
    pen.engrave(flame, { angle: 90, spacing: 1.4, width: 0.45, outline: 1.1 }),
  ].join("");
};

/** Canada: a maple leaf, as it falls in autumn, veined and toothed. */
const canada: NationalSymbol = (pen) => {
  // Three main lobes, each with its lesser points, and two small lobes by the stem.
  const lobes = [
    { at: -90, amp: 1, w: 0.22 },
    { at: -70, amp: 0.6, w: 0.1 },
    { at: -110, amp: 0.6, w: 0.1 },
    { at: -32, amp: 0.9, w: 0.21 },
    { at: -12, amp: 0.55, w: 0.08 },
    { at: -50, amp: 0.5, w: 0.07 },
    { at: -148, amp: 0.9, w: 0.21 },
    { at: -168, amp: 0.55, w: 0.08 },
    { at: -130, amp: 0.5, w: 0.07 },
    { at: 22, amp: 0.5, w: 0.13 },
    { at: 158, amp: 0.5, w: 0.13 },
  ];
  const outline = Array.from({ length: 240 }, (_, i): [number, number] => {
    const t = (2 * Math.PI * i) / 240;
    const degrees = (t * 180) / Math.PI - 180;
    const lobe = lobes.reduce((sum, { at, amp, w }) => {
      const d = ((((degrees - at) % 360) + 540) % 360) - 180;
      return sum + amp * Math.exp(-(((d * Math.PI) / 180 / w) ** 2));
    }, 0);
    const teeth = 0.055 * (1 - Math.abs(((i * 11) % 24) / 12 - 1));
    const r = 60 * (0.3 + 0.7 * Math.min(1, lobe) + teeth);
    return [r * Math.cos((degrees * Math.PI) / 180), -6 + r * Math.sin((degrees * Math.PI) / 180) * 0.95];
  });
  const veins = lobes.filter(({ amp }) => amp >= 0.9 || amp === 0.5).map(({ at, amp }) => {
    const r = 60 * (0.24 + 0.76 * amp) * 0.86;
    const a = (at * Math.PI) / 180;
    return `M${pen.xy(0, 6)}L${pen.xy(r * Math.cos(a), -6 + r * Math.sin(a) * 0.95)}`;
  }).join("");
  const stem = pen.smooth([[0, 6], [1, 26], [4, 44], [8, 58]], false);
  return [
    pen.line(stem, { width: 2.2 }),
    pen.engrave(pen.poly(outline), { angle: 60, spacing: 2.2, width: 0.5, outline: 1.3 }),
    pen.line(veins, { width: 1 }),
  ].join("");
};

/** Mexico: El Castillo at Chichén Itzá, its stairs up the middle. */
const mexico: NationalSymbol = (pen) => {
  const tiers = Array.from({ length: 7 }, (_, i) => {
    const bottom = 54 - i * 11;
    const half = 60 - i * 6.2;
    return pen.poly([[-half, bottom], [half, bottom], [half - 2.4, bottom - 11], [-half + 2.4, bottom - 11]]);
  });
  const temple = pen.poly([[-16, -23], [16, -23], [15, -44], [-15, -44]]);
  const roof = pen.poly([[-18, -44], [18, -44], [18, -48], [-18, -48]]);
  const stairs = pen.poly([[-10, 54], [10, 54], [7, -23], [-7, -23]]);
  const steps = Array.from({ length: 19 }, (_, i) => {
    const y = 54 - i * 4.1;
    const half = 10 - (i * 3) / 19;
    return `M${pen.xy(-half, y)}L${pen.xy(half, y)}`;
  }).join("");
  const balustrades = `M${pen.xy(-10, 54)}L${pen.xy(-7, -23)}M${pen.xy(10, 54)}L${pen.xy(7, -23)}`;
  const heads = pen.smooth([[-16, 54], [-10, 50], [-8, 54]]) + pen.smooth([[16, 54], [10, 50], [8, 54]]);
  return [
    ...tiers.map((d) => pen.engrave(d, { angle: 0, spacing: 2.6, width: 0.45 })),
    pen.solid(stairs, pen.palette.bg),
    pen.line(steps, { width: 0.7 }),
    pen.line(balustrades, { width: 1.4 }),
    pen.solid(heads),
    pen.engrave(temple, { angle: 90, spacing: 2, width: 0.45 }),
    pen.solid(pen.poly([[-4, -23], [4, -23], [4, -35], [-4, -35]]), pen.palette.ink),
    pen.engrave(roof, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.4 }),
    ground(pen, -62, 62, 56),
  ].join("");
};

/** Brazil: Sugarloaf Mountain over the bay, the cable car running to it. */
const brazil: NationalSymbol = (pen) => {
  const sugarloaf = pen.smooth([[4, 44], [8, 10], [14, -24], [24, -46], [36, -52], [48, -40], [54, -12], [58, 20], [60, 44]]);
  const urca = pen.smooth([[-58, 44], [-54, 18], [-44, 2], [-30, -4], [-18, 2], [-8, 18], [-2, 44]]);
  const cable = pen.smooth([[-30, -4], [0, -12], [34, -52]], false);
  const car = pen.poly([[-2, -20], [8, -22], [8, -14], [-2, -12]]);
  const waves = [48, 53, 58].map((y) => pen.smooth(Array.from({ length: 10 }, (_, j): [number, number] => [-62 + j * 13.8, y + (j % 2 === 0 ? 0 : 2.2)]), false)).join("");
  return [
    pen.engrave(urca, { angle: 70, spacing: 2.4, width: 0.45, outline: 1.2 }),
    pen.engrave(sugarloaf, { angle: 100, spacing: 2, width: 0.5, color: pen.palette.ink, outline: 1.3 }),
    pen.line(cable, { width: 0.9 }),
    pen.line(`M${pen.xy(3, -18)}L${pen.xy(3, -22)}`, { width: 0.9 }),
    pen.engrave(car, { angle: 0, spacing: 1.2, width: 0.4, outline: 0.9 }),
    pen.line(waves, { color: pen.palette.accent, width: 1 }),
  ].join("");
};

/** Argentina: mate in its gourd, the bombilla standing in it. */
const argentina: NationalSymbol = (pen) => {
  const gourd = pen.smooth([[-22, -6], [-30, 10], [-32, 28], [-26, 44], [-14, 52], [14, 52], [26, 44], [32, 28], [30, 10], [22, -6]]);
  const rim = pen.smooth([[-24, -6], [0, -12], [24, -6], [0, 0]]);
  const band = pen.poly([[-25, -2], [25, -2], [27, 6], [-27, 6]]);
  const yerba = pen.smooth([[-20, -7], [-10, -11], [2, -12], [14, -10], [20, -7], [6, -4], [-8, -4]]);
  const bombilla = pen.poly(limbPoints([[-6, 18, 3.2], [2, -20, 2.6], [10, -54, 2.2], [13, -64, 2.2]]).map(([x, y]) => [x, y]));
  const mouth = pen.smooth([[11, -70], [16, -70], [16, -64], [11, -63]]);
  const foot = pen.poly([[-18, 52], [18, 52], [20, 58], [-20, 58]]);
  return [
    pen.engrave(foot, { angle: 0, spacing: 1.4, color: pen.palette.ink, width: 0.45 }),
    pen.engrave(gourd, { angle: 75, spacing: 2.4, width: 0.5, outline: 1.3 }),
    pen.engrave(band, { angle: 0, spacing: 1.2, color: pen.palette.ink, width: 0.4, outline: 1 }),
    pen.engrave(yerba, { angle: 45, spacing: 1.2, width: 0.5, outline: 1 }),
    pen.line(rim, { width: 1.2 }),
    pen.engrave(bombilla, { angle: 10, spacing: 1, width: 0.35, color: pen.palette.ink, outline: 1 }),
    pen.engrave(mouth, { angle: 0, spacing: 1, width: 0.35, color: pen.palette.ink, outline: 1 }),
  ].join("");
};

export const AMERICAS_SYMBOLS: Readonly<Record<string, NationalSymbol>> = {
  us: unitedStates,
  ca: canada,
  mx: mexico,
  br: brazil,
  ar: argentina,
};
