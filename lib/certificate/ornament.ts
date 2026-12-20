// SVG drawn behind the certificate: the engraved double rule with a guilloche band between
// its lines, and the small day grid. Pure string
// builders; colours are passed in.

const TAU = Math.PI * 2;

function round(value: number): string {
  return (Math.round(value * 10) / 10).toString();
}

function pathOf(points: [number, number][]): string {
  return points.map(([x, y], index) => `${index === 0 ? "M" : "L"}${round(x)} ${round(y)}`).join("");
}

export function svgDataUri(svg: string): string {
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

/** Interlaced sine waves along one straight run of the band. */
function waves(
  from: [number, number],
  to: [number, number],
  amplitude: number,
  wavelength: number,
  strands: number,
): string[] {
  const [x0, y0] = from;
  const [x1, y1] = to;
  const length = Math.hypot(x1 - x0, y1 - y0);
  const [ux, uy] = [(x1 - x0) / length, (y1 - y0) / length];
  const [nx, ny] = [-uy, ux];
  const steps = Math.ceil(length / 2);

  return Array.from({ length: strands }, (_, strand) => {
    const phase = (TAU * strand) / strands;
    const points = Array.from({ length: steps + 1 }, (_, step): [number, number] => {
      const along = (length * step) / steps;
      const offset = amplitude * Math.sin((TAU * along) / wavelength + phase);
      return [x0 + ux * along + nx * offset, y0 + uy * along + ny * offset];
    });
    return pathOf(points);
  });
}

export function frameSvg({
  width,
  height,
  inset,
  band,
  accent,
}: {
  width: number;
  height: number;
  inset: number;
  band: number;
  accent: string;
}): string {
  const outer = { x: inset, y: inset, w: width - 2 * inset, h: height - 2 * inset };
  const inner = { x: inset + band, y: inset + band, w: width - 2 * (inset + band), h: height - 2 * (inset + band) };
  const middle = inset + band / 2;
  const amplitude = band / 2 - 2;
  const wavelength = band * 1.6;

  const bandPaths = [
    ...waves([middle, middle], [width - middle, middle], amplitude, wavelength, 4),
    ...waves([middle, height - middle], [width - middle, height - middle], amplitude, wavelength, 4),
    ...waves([middle, middle], [middle, height - middle], amplitude, wavelength, 4),
    ...waves([width - middle, middle], [width - middle, height - middle], amplitude, wavelength, 4),
  ];
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `<defs><clipPath id="band"><path fill-rule="evenodd" d="M${outer.x} ${outer.y}h${outer.w}v${outer.h}h${-outer.w}z M${inner.x} ${inner.y}h${inner.w}v${inner.h}h${-inner.w}z"/></clipPath></defs>`,
    `<g fill="none" stroke="${accent}" stroke-width="0.8" stroke-opacity="0.55" clip-path="url(#band)">`,
    ...bandPaths.map((d) => `<path d="${d}"/>`),
    `</g>`,
    `<rect x="${outer.x}" y="${outer.y}" width="${outer.w}" height="${outer.h}" fill="none" stroke="${accent}" stroke-width="3"/>`,
    `<rect x="${inner.x}" y="${inner.y}" width="${inner.w}" height="${inner.h}" fill="none" stroke="${accent}" stroke-width="1.2"/>`,
    `</svg>`,
  ].join("");
}

/**
 * The day as 24 x 60 cells with this minute marked: filled when it is an entry, outlined
 * when it is still open. The certificate's most explanatory element; never cut.
 */
export function miniGridSvg({
  minuteIndex,
  cell,
  gap,
  line,
  accent,
  filled,
}: {
  minuteIndex: number;
  cell: number;
  gap: number;
  line: string;
  accent: string;
  filled: boolean;
}): { svg: string; width: number; height: number } {
  const pitch = cell + gap;
  const width = 60 * pitch - gap;
  const height = 24 * pitch - gap;
  const x = (minuteIndex % 60) * pitch;
  const y = Math.floor(minuteIndex / 60) * pitch;
  const mark = filled
    ? `<rect x="${round(x)}" y="${round(y)}" width="${round(cell)}" height="${round(cell)}" fill="${accent}"/>`
    : `<rect x="${round(x + 0.75)}" y="${round(y + 0.75)}" width="${round(cell - 1.5)}" height="${round(cell - 1.5)}" fill="none" stroke="${accent}" stroke-width="1.5"/>`;

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${round(width)}" height="${round(height)}" viewBox="0 0 ${round(width)} ${round(height)}">`,
    `<defs><pattern id="cell" width="${round(pitch)}" height="${round(pitch)}" patternUnits="userSpaceOnUse">`,
    `<rect x="0.5" y="0.5" width="${round(cell - 1)}" height="${round(cell - 1)}" fill="none" stroke="${line}" stroke-width="1"/>`,
    `</pattern></defs>`,
    `<rect width="${round(width)}" height="${round(height)}" fill="url(#cell)"/>`,
    mark,
    `</svg>`,
  ].join("");
  return { svg, width: Math.round(width), height: Math.round(height) };
}
