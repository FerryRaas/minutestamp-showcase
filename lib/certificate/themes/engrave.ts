// Pure SVG builders for engraved certificate art: rings, tick scales, hatched fills and
// polar geometry. Colours are passed in; no hex value is written here.

export type Point = readonly [number, number];

export function round(value: number): string {
  return (Math.round(value * 10) / 10).toString();
}

export function pathOf(points: readonly Point[], close = true): string {
  const d = points.map(([x, y], index) => `${index === 0 ? "M" : "L"}${round(x)} ${round(y)}`).join("");
  return close ? `${d}Z` : d;
}

/** A point at `degrees` clockwise from twelve o'clock. */
export function polar(cx: number, cy: number, r: number, degrees: number): Point {
  const radians = ((degrees - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(radians), cy + r * Math.sin(radians)];
}

export function ring(cx: number, cy: number, r: number, color: string, width: number, opacity = 1): string {
  const fade = opacity === 1 ? "" : ` stroke-opacity="${opacity}"`;
  return `<circle cx="${round(cx)}" cy="${round(cy)}" r="${round(r)}" fill="none" stroke="${color}" stroke-width="${round(width)}"${fade}/>`;
}

/** `count` radial ticks between two radii; every `every`th one runs further in. */
export function ticks(
  cx: number,
  cy: number,
  { outer, inner, count, every, color, width = 1 }: { outer: number; inner: number; count: number; every: number; color: string; width?: number },
): string {
  const d: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const degrees = (360 * i) / count;
    const reach = i % every === 0 ? inner - (outer - inner) * 0.6 : inner;
    const [x1, y1] = polar(cx, cy, outer, degrees);
    const [x2, y2] = polar(cx, cy, reach, degrees);
    d.push(`M${round(x1)} ${round(y1)}L${round(x2)} ${round(y2)}`);
  }
  return `<path d="${d.join("")}" stroke="${color}" stroke-width="${round(width)}" fill="none"/>`;
}

/** An annulus sector from `from` to `to` degrees, clockwise from twelve o'clock. */
export function sectorPath(cx: number, cy: number, innerR: number, outerR: number, from: number, to: number): string {
  const sweep = Math.max(0, Math.min(359.99, to - from));
  const large = sweep > 180 ? 1 : 0;
  const [ox1, oy1] = polar(cx, cy, outerR, from);
  const [ox2, oy2] = polar(cx, cy, outerR, from + sweep);
  const [ix2, iy2] = polar(cx, cy, innerR, from + sweep);
  const [ix1, iy1] = polar(cx, cy, innerR, from);
  return [
    `M${round(ox1)} ${round(oy1)}`,
    `A${round(outerR)} ${round(outerR)} 0 ${large} 1 ${round(ox2)} ${round(oy2)}`,
    `L${round(ix2)} ${round(iy2)}`,
    `A${round(innerR)} ${round(innerR)} 0 ${large} 0 ${round(ix1)} ${round(iy1)}`,
    "Z",
  ].join("");
}

/**
 * An engraver's fill: parallel lines at `angle` degrees, clipped to the shape `d`, which
 * lies within `box`. Clip ids come from `ids` so several fills can share one drawing.
 */
export function hatch(
  ids: () => string,
  d: string,
  {
    box,
    color,
    angle,
    spacing,
    width = 0.8,
    outline = 0,
  }: { box: { x: number; y: number; width: number; height: number }; color: string; angle: number; spacing: number; width?: number; outline?: number },
): string {
  const id = ids();
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const reach = Math.hypot(box.width, box.height) / 2 + spacing;
  const radians = (angle * Math.PI) / 180;
  const [dx, dy] = [Math.cos(radians), Math.sin(radians)];
  const lines: string[] = [];
  for (let offset = -reach; offset <= reach; offset += spacing) {
    const [px, py] = [cx - dy * offset, cy + dx * offset];
    lines.push(`M${round(px - dx * reach)} ${round(py - dy * reach)}L${round(px + dx * reach)} ${round(py + dy * reach)}`);
  }
  return [
    `<clipPath id="${id}"><path d="${d}"/></clipPath>`,
    `<path d="${lines.join("")}" stroke="${color}" stroke-width="${round(width)}" fill="none" clip-path="url(#${id})"/>`,
    outline > 0 ? `<path d="${d}" stroke="${color}" stroke-width="${round(outline)}" fill="none"/>` : "",
  ].join("");
}

/** A generator of clip ids unique within one drawing. */
export function idSequence(prefix: string): () => string {
  let next = 0;
  return () => `${prefix}${next++}`;
}

// Shapes -----------------------------------------------------------------------------------

export function rotate([x, y]: Point, [cx, cy]: Point, degrees: number): Point {
  const radians = (degrees * Math.PI) / 180;
  return [cx + (x - cx) * Math.cos(radians) - (y - cy) * Math.sin(radians), cy + (x - cx) * Math.sin(radians) + (y - cy) * Math.cos(radians)];
}

/** A star of `points` points, alternating between two radii, the first point straight up. */
export function starPoints(cx: number, cy: number, outer: number, inner: number, points: number, tiltDegrees = 0): Point[] {
  return Array.from({ length: points * 2 }, (_, i): Point => polar(cx, cy, i % 2 === 0 ? outer : inner, tiltDegrees + (180 * i) / points));
}

/** The classic heart curve, `size` across, tilted about its centre. */
export function heartPoints(cx: number, cy: number, size: number, tiltDegrees = 0, samples = 160): Point[] {
  const s = size / 34;
  return Array.from({ length: samples }, (_, i): Point => {
    const t = (2 * Math.PI * i) / samples;
    const x = 16 * Math.sin(t) ** 3;
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) + 2.5;
    return rotate([cx + x * s, cy + y * s], [cx, cy], tiltDegrees);
  });
}

export function ellipsePoints(cx: number, cy: number, rx: number, ry: number, tiltDegrees = 0, count = 120): Point[] {
  return Array.from({ length: count }, (_, i): Point =>
    rotate([cx + rx * Math.cos((2 * Math.PI * i) / count), cy + ry * Math.sin((2 * Math.PI * i) / count)], [cx, cy], tiltDegrees),
  );
}

/** A crescent: the disc of radius r with the `bite` disc taken out, walked as one outline. */
export function crescentPoints(cx: number, cy: number, r: number, bite: Point, biteR: number, samples = 720): Point[] {
  const inside = ([x, y]: Point, [bx, by]: Point, br: number) => (x - bx) ** 2 + (y - by) ** 2 < br ** 2;
  const circle = ([ox, oy]: Point, radius: number) =>
    Array.from({ length: samples }, (_, i): Point => [ox + radius * Math.cos((2 * Math.PI * i) / samples), oy + radius * Math.sin((2 * Math.PI * i) / samples)]);
  const outer = circle([cx, cy], r).filter((p) => !inside(p, bite, biteR));
  const inner = circle(bite, biteR).filter((p) => inside(p, [cx, cy], r));
  const angle = ([x, y]: Point, [ox, oy]: Point) => Math.atan2(y - oy, x - ox);
  const gapAt = Math.atan2(bite[1] - cy, bite[0] - cx);
  const norm = (a: number) => (a - gapAt + 4 * Math.PI) % (2 * Math.PI);
  outer.sort((p, q) => norm(angle(p, [cx, cy])) - norm(angle(q, [cx, cy])));
  inner.sort((p, q) => norm(angle(q, bite)) - norm(angle(p, bite)));
  return [...outer, ...inner];
}

/**
 * A pine or fir in tiers, apex up, standing on `base` with its trunk; `height` includes
 * the trunk, `width` is the lowest tier's span.
 */
export function pinePoints(x: number, base: number, height: number, width: number, tiers = 4): Point[] {
  const crown = height * 0.9;
  const top = base - height;
  const trunk = width * 0.07;
  const right: Point[] = [];
  for (let t = 0; t < tiers; t += 1) {
    const bottom = top + (crown * (t + 1)) / tiers;
    right.push([x + (width / 2) * (0.35 + (0.65 * (t + 1)) / tiers), bottom]);
    if (t < tiers - 1) right.push([x + (width / 2) * 0.45 * (0.35 + (0.65 * (t + 2)) / tiers), bottom - crown * 0.04]);
  }
  const lowest = top + crown;
  right.push([x + trunk, lowest], [x + trunk, base]);
  const left = right.map(([px, py]): Point => [2 * x - px, py]).reverse();
  return [[x, top], ...right, ...left];
}

/** A limb, stalk or branch along `points` ([x, y, width]), as one closed outline. */
export function limbPoints(points: readonly (readonly [number, number, number])[]): Point[] {
  const sides = points.map(([x, y, width], i) => {
    const [px, py] = points[Math.max(0, i - 1)];
    const [nx, ny] = points[Math.min(points.length - 1, i + 1)];
    const length = Math.hypot(nx - px, ny - py) || 1;
    const [ux, uy] = [-(ny - py) / length, (nx - px) / length];
    return { left: [x + (ux * width) / 2, y + (uy * width) / 2] as Point, right: [x - (ux * width) / 2, y - (uy * width) / 2] as Point };
  });
  return [...sides.map((side) => side.left), ...sides.map((side) => side.right).reverse()];
}

export type Cubic = readonly [Point, Point, Point, Point];

/** A point along a cubic curve at `t` from 0 to 1, with the curve's heading there in degrees. */
export function cubicAt([p0, p1, p2, p3]: Cubic, t: number): { point: Point; degrees: number } {
  const u = 1 - t;
  const at = (i: 0 | 1) => u * u * u * p0[i] + 3 * u * u * t * p1[i] + 3 * u * t * t * p2[i] + t * t * t * p3[i];
  const slope = (i: 0 | 1) => 3 * u * u * (p1[i] - p0[i]) + 6 * u * t * (p2[i] - p1[i]) + 3 * t * t * (p3[i] - p2[i]);
  return { point: [at(0), at(1)], degrees: (Math.atan2(slope(1), slope(0)) * 180) / Math.PI };
}

export function cubicPath([p0, p1, p2, p3]: Cubic): string {
  const xy = ([x, y]: Point) => `${round(x)} ${round(y)}`;
  return `M${xy(p0)}C${xy(p1)} ${xy(p2)} ${xy(p3)}`;
}

// Globes ------------------------------------------------------------------------------------

/** How a globe is seen: its axis leant `tilt` degrees clockwise, the eye `elevation` above its equator. */
export type SphereView = { readonly tilt: number; readonly elevation: number };

/** A point of latitude and longitude on a globe, and whether it faces the eye. */
export function spherePoint(cx: number, cy: number, r: number, lat: number, lon: number, { tilt, elevation }: SphereView): { point: Point; visible: boolean } {
  const rad = Math.PI / 180;
  const [phi, lambda, e, t] = [lat * rad, lon * rad, elevation * rad, tilt * rad];
  const across = Math.cos(phi) * Math.sin(lambda);
  const up = Math.sin(phi) * Math.cos(e) - Math.cos(phi) * Math.cos(lambda) * Math.sin(e);
  const toward = Math.sin(phi) * Math.sin(e) + Math.cos(phi) * Math.cos(lambda) * Math.cos(e);
  return {
    point: [cx + r * (across * Math.cos(t) + up * Math.sin(t)), cy + r * (across * Math.sin(t) - up * Math.cos(t))],
    visible: toward >= -1e-9,
  };
}

/** The runs of a line of [latitude, longitude] pairs that face the eye, as path data. */
export function spherePath(cx: number, cy: number, r: number, coordinates: readonly Point[], view: SphereView): string {
  let d = "";
  let drawing = false;
  for (const [lat, lon] of coordinates) {
    const { point, visible } = spherePoint(cx, cy, r, lat, lon, view);
    d += visible ? `${drawing ? "L" : "M"}${round(point[0])} ${round(point[1])}` : "";
    drawing = visible;
  }
  return d;
}

export function parallelOf(lat: number, step = 3): Point[] {
  return Array.from({ length: Math.round(360 / step) + 1 }, (_, i): Point => [lat, -180 + i * step]);
}

export function meridianOf(lon: number, step = 3): Point[] {
  return Array.from({ length: Math.round(180 / step) + 1 }, (_, i): Point => [-90 + i * step, lon]);
}

/** A four-pointed glint. */
export function sparkle(cx: number, cy: number, r: number, color: string): string {
  return `<path d="${pathOf(starPoints(cx, cy, r, r * 0.22, 4))}" fill="${color}"/>`;
}

/** The medallion every occasion's emblem sits in: two rings, a tick scale, an inner ring. */
export function medallion(cx: number, cy: number, r: number, accent: string, faint: string): string {
  const k = r / 108;
  return [
    ring(cx, cy, r, accent, 2.2 * k),
    ring(cx, cy, r - 7 * k, accent, 0.9 * k),
    ticks(cx, cy, { outer: r - 7 * k, inner: r - 15 * k, count: 120, every: 10, color: accent, width: k }),
    ring(cx, cy, r - 24 * k, faint, k),
  ].join("");
}

/**
 * Calls `draw` at even steps along the middle of the frame's band, on all four sides;
 * `vertical` is true on the left and right runs.
 */
export function alongBand(
  { width, height, inset, band }: { width: number; height: number; inset: number; band: number },
  step: number,
  draw: (x: number, y: number, vertical: boolean) => string,
): string {
  const middle = inset + band / 2;
  const parts: string[] = [];
  for (let x = inset + band + step / 2; x < width - inset - band; x += step) parts.push(draw(x, middle, false), draw(x, height - middle, false));
  for (let y = inset + band + step / 2; y < height - inset - band; y += step) parts.push(draw(middle, y, true), draw(width - middle, y, true));
  return parts.join("");
}
