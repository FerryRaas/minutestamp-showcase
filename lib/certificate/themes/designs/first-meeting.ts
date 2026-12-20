import { alongBand, hatch, idSequence, medallion, pathOf, rotate, round, sparkle, type Point } from "@/lib/certificate/themes/engrave";
import type { ThemeDrawing } from "@/lib/certificate/themes/types";

// A first meeting: two orbits crossing, a body on each arriving at the
// same point at the same moment, a glint where they meet; a band of linked rings.

/** A point on an ellipse about (cx, cy) at parameter t, the ellipse turned by `tilt`. */
function orbitAt(cx: number, cy: number, rx: number, ry: number, tilt: number, t: number): Point {
  return rotate([cx + rx * Math.cos(t), cy + ry * Math.sin(t)], [cx, cy], tilt);
}

export const firstMeeting: ThemeDrawing = {
  band: (frame) => {
    const { band, palette } = frame;
    const f = band / 24;
    const step = 24 * f;
    return alongBand(frame, step, (x, y, vertical) => {
      const [dx, dy] = vertical ? [0, 2.4 * f] : [2.4 * f, 0];
      const ring = (sx: number, sy: number) => `<circle cx="${round(sx)}" cy="${round(sy)}" r="${round(3.8 * f)}" fill="none" stroke="${palette.accent}" stroke-width="${round(1 * f)}"/>`;
      return ring(x - dx, y - dy) + ring(x + dx, y + dy);
    });
  },

  emblem: ({ cx, cy, r, palette }) => {
    const k = r / 108;
    const ids = idSequence("first-meeting-");
    const { accent, ink, bg, dim } = palette;
    const stroke = (color: string, width: number) => `stroke="${color}" stroke-width="${round(width * k)}" stroke-linecap="round" fill="none"`;
    const [ox, oy] = [cx - 8 * k, cy + 2 * k];
    const [rx, ry] = [70 * k, 22 * k];
    const tilt = 17;
    const orbits = [
      { tilt, color: accent },
      { tilt: -tilt, color: ink },
    ];

    // Where the orbits cross on the right; each body is drawn short of it on its own orbit.
    const meet: Point = (() => {
      const u = Math.cos((tilt * Math.PI) / 180);
      const v = Math.sin((tilt * Math.PI) / 180);
      return [ox + 1 / Math.sqrt((u / rx) ** 2 + (v / ry) ** 2), oy];
    })();
    const parameterAt = (tilt: number) => {
      let best = 0;
      let distance = Infinity;
      for (let i = 0; i < 720; i += 1) {
        const t = (2 * Math.PI * i) / 720;
        const [x, y] = orbitAt(ox, oy, rx, ry, tilt, t);
        const d = Math.hypot(x - meet[0], y - meet[1]);
        if (d < distance) [best, distance] = [t, d];
      }
      return best;
    };

    const ellipse = (tilt: number, scale: number) =>
      pathOf(Array.from({ length: 120 }, (_, i) => orbitAt(ox, oy, rx * scale, ry * scale, tilt, (2 * Math.PI * i) / 120)));
    const trail = (tilt: number, side: 1 | -1) => {
      const t = parameterAt(tilt);
      return pathOf(Array.from({ length: 16 }, (_, i) => orbitAt(ox, oy, rx, ry, tilt, t - side * (0.66 + i * 0.05))), false);
    };

    const body = (tilt: number, side: 1 | -1, color: string) => {
      const t = parameterAt(tilt) - side * 0.52;
      const [bx, by] = orbitAt(ox, oy, rx, ry, tilt, t);
      const disc = pathOf(Array.from({ length: 48 }, (_, i): Point => [bx + 6 * k * Math.cos((2 * Math.PI * i) / 48), by + 6 * k * Math.sin((2 * Math.PI * i) / 48)]));
      const shade = pathOf(Array.from({ length: 48 }, (_, i): Point => [bx + 2.2 * k + 6 * k * Math.cos((2 * Math.PI * i) / 48), by + 1.8 * k + 6 * k * Math.sin((2 * Math.PI * i) / 48)]));
      const box = { x: bx - 10 * k, y: by - 10 * k, width: 20 * k, height: 20 * k };
      const clip = ids();
      return [
        `<path d="${disc}" fill="${bg}"/>`,
        hatch(ids, disc, { box, color, angle: 45, spacing: 2.2 * k, width: 0.6 * k }),
        `<clipPath id="${clip}"><path d="${disc}"/></clipPath>`,
        `<g clip-path="url(#${clip})">${hatch(ids, shade, { box, color, angle: -45, spacing: 1.6 * k, width: 0.6 * k })}</g>`,
        `<path d="${disc}" ${stroke(ink, 1.2)}/>`,
      ].join("");
    };

    const field = [[-58, -44], [-34, -62], [22, -60], [60, -40], [-66, 30], [-40, 56], [30, 58], [66, 34], [-8, -40], [4, 44]]
      .map(([x, y], i) => `<circle cx="${round(cx + x * k)}" cy="${round(cy + y * k)}" r="${round((i % 3 === 0 ? 1.1 : 0.7) * k)}" fill="${dim}"/>`)
      .join("");

    return [
      medallion(cx, cy, r, accent, palette.faint),
      field,
      ...orbits.map((orbit) => `<path d="${ellipse(orbit.tilt, 0.8)}" ${stroke(orbit.color, 0.5)} stroke-dasharray="${round(1.5 * k)} ${round(3 * k)}"/>`),
      ...orbits.map((orbit) => `<path d="${ellipse(orbit.tilt, 1)}" ${stroke(orbit.color, 1)}/>`),
      `<path d="${trail(tilt, 1)}" ${stroke(accent, 2.2)} stroke-opacity="0.5"/>`,
      `<path d="${trail(-tilt, -1)}" ${stroke(ink, 2.2)} stroke-opacity="0.35"/>`,
      body(tilt, 1, accent),
      body(-tilt, -1, ink),
      sparkle(meet[0], meet[1], 8 * k, accent),
      sparkle(meet[0], meet[1], 3.5 * k, ink),
    ].join("");
  },
};
