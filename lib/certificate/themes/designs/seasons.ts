import { alongBand, hatch, idSequence, medallion, meridianOf, parallelOf, polar, round, spherePath, spherePoint, type SphereView } from "@/lib/certificate/themes/engrave";
import type { ThemeDrawing } from "@/lib/certificate/themes/types";

// The equinoxes and solstices: the sun's light reaching the globe level,
// falling straight down on the equator at an equinox and on a tropic at a solstice, with
// the sunlit half engraved and the terminator through the poles' circles. It is true in
// both hemispheres, so nothing in it says spring or autumn, summer or winter. An arrow
// by the globe shows where the overhead sun is heading: across the equator northward in
// March and southward in September, stopping at its tropic in June and December.
// A band of half-lit globes.

const TROPIC = 23.44;
const POLAR = 90 - TROPIC;

type Course = "northward" | "southward" | "turns at the northern tropic" | "turns at the southern tropic";

function seasonDrawing(declination: number, course: Course): ThemeDrawing {
  return {
    band: (frame) => {
      const { band, palette } = frame;
      const f = band / 24;
      const step = 26 * f;
      return alongBand(frame, step, (x, y) => {
        const radius = 4.2 * f;
        const lit = `M${round(x)} ${round(y - radius)}A${round(radius)} ${round(radius)} 0 0 0 ${round(x)} ${round(y + radius)}Z`;
        return `<path d="${lit}" fill="${palette.accent}"/><circle cx="${round(x)}" cy="${round(y)}" r="${round(radius)}" fill="none" stroke="${palette.accent}" stroke-width="${round(0.9 * f)}"/>`;
      });
    },

    emblem: ({ cx, cy, r, palette }) => {
      const k = r / 108;
      const ids = idSequence("season-");
      const { accent, ink, bg, dim } = palette;
      const box = { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r };
      const stroke = (color: string, width: number) => `stroke="${color}" stroke-width="${round(width * k)}" stroke-linecap="round" stroke-linejoin="round" fill="none"`;

      // The globe, seen side on with the sun to its left, its axis leant towards the sun by
      // the sun's declination, so the rays meet the limb square at that latitude.
      const [gx, gy, gr] = [cx + 16 * k, cy + 4 * k, 44 * k];
      const view: SphereView = { tilt: -declination, elevation: 0 };
      const line = (coordinates: Parameters<typeof spherePath>[3]) => spherePath(gx, gy, gr, coordinates, view);
      // A point on the limb, on the sun's side (-90) or the night side (90).
      const limbAt = (lat: number, radius = gr, lon = -90) => spherePoint(gx, gy, radius, lat, lon, view).point;

      const sunlit = `M${round(gx)} ${round(gy - gr)}A${round(gr)} ${round(gr)} 0 0 0 ${round(gx)} ${round(gy + gr)}Z`;
      const meridians = [-60, -30, 0, 30, 60].map((lon) => line(meridianOf(lon))).join("");
      const tropics = [TROPIC, -TROPIC].filter((lat) => lat !== declination).map((lat) => line(parallelOf(lat))).join("");
      const polarCircles = [POLAR, -POLAR].map((lat) => line(parallelOf(lat))).join("");
      const equator = declination === 0 ? "" : line(parallelOf(0));
      const overhead = line(parallelOf(declination));
      const north = spherePoint(gx, gy, gr + 12 * k, 90, 0, view).point;
      const south = spherePoint(gx, gy, gr + 12 * k, -90, 0, view).point;

      // The sun and its level rays; the middle one meets the globe where the sun is overhead.
      const [sx, sy] = [cx - 60 * k, gy];
      const sunRays = Array.from({ length: 12 }, (_, i) => {
        const [x1, y1] = polar(sx, sy, 13 * k, i * 30);
        const [x2, y2] = polar(sx, sy, (i % 2 === 0 ? 19 : 16) * k, i * 30);
        return `M${round(x1)} ${round(y1)}L${round(x2)} ${round(y2)}`;
      }).join("");
      const levelRays = [-20, 0, 20]
        .map((dy) => {
          const y = gy + dy * k;
          const end = gx - Math.sqrt(gr ** 2 - (dy * k) ** 2) - 2 * k;
          const head = 3 * k;
          return `M${round(sx + 24 * k)} ${round(y)}L${round(end)} ${round(y)}M${round(end - head)} ${round(y - head * 0.7)}L${round(end)} ${round(y)}L${round(end - head)} ${round(y + head * 0.7)}`;
        })
        .join("");
      const [ox, oy] = limbAt(declination);

      // Where the overhead sun is heading, drawn just off the limb on the night side, clear
      // of the rays.
      const offset = gr + 8 * k;
      const arc = (from: number, to: number) =>
        Array.from({ length: 13 }, (_, i) => {
          const [x, y] = limbAt(from + ((to - from) * i) / 12, offset, 90);
          return `${i === 0 ? "M" : "L"}${round(x)} ${round(y)}`;
        }).join("");
      const arrowhead = (from: number, to: number) => {
        const [tx, ty] = limbAt(to, offset, 90);
        const [bx, by] = limbAt(to - Math.sign(to - from) * 4, offset, 90);
        const [ux, uy] = [(tx - bx) / Math.hypot(tx - bx, ty - by), (ty - by) / Math.hypot(tx - bx, ty - by)];
        const size = 3.2 * k;
        return `M${round(tx - ux * size - uy * size * 0.7)} ${round(ty - uy * size + ux * size * 0.7)}L${round(tx)} ${round(ty)}L${round(tx - ux * size + uy * size * 0.7)} ${round(ty - uy * size - ux * size * 0.7)}`;
      };
      const stop = (lat: number) => {
        const [x1, y1] = limbAt(lat, gr + 3 * k, 90);
        const [x2, y2] = limbAt(lat, gr + 13 * k, 90);
        return `M${round(x1)} ${round(y1)}L${round(x2)} ${round(y2)}`;
      };
      const [from, to] =
        course === "northward" ? [-15, 15]
        : course === "southward" ? [15, -15]
        : course === "turns at the northern tropic" ? [declination - 26, declination - 4]
        : [declination + 26, declination + 4];
      const heading = `${arc(from, to)}${arrowhead(from, to)}${course.startsWith("turns") ? stop(declination) : ""}`;

      const stars = [[-62, -44], [-40, -62], [-70, 38], [-44, 52], [58, -52], [66, 44], [4, -66], [-18, 62]]
        .map(([x, y], i) => `<circle cx="${round(cx + x * k)}" cy="${round(cy + y * k)}" r="${round((i % 3 === 0 ? 1.1 : 0.7) * k)}" fill="${dim}"/>`)
        .join("");

      return [
        medallion(cx, cy, r, accent, palette.faint),
        stars,
        `<path d="M${round(north[0])} ${round(north[1])}L${round(south[0])} ${round(south[1])}" ${stroke(dim, 0.8)}/>`,
        `<circle cx="${round(gx)}" cy="${round(gy)}" r="${round(gr)}" fill="${bg}"/>`,
        hatch(ids, sunlit, { box, color: accent, angle: 0, spacing: 2.4 * k, width: 0.7 * k }),
        `<path d="${meridians}" ${stroke(dim, 0.6)}/>`,
        `<path d="${polarCircles}" ${stroke(dim, 0.6)} stroke-dasharray="${round(2 * k)} ${round(2 * k)}"/>`,
        `<path d="${tropics}${equator}" ${stroke(ink, 0.8)}/>`,
        `<path d="${overhead}" ${stroke(ink, 1.8)}/>`,
        `<path d="M${round(gx)} ${round(gy - gr)}L${round(gx)} ${round(gy + gr)}" ${stroke(ink, 1)}/>`,
        `<circle cx="${round(gx)}" cy="${round(gy)}" r="${round(gr)}" ${stroke(ink, 1.5)}/>`,
        `<circle cx="${round(sx)}" cy="${round(sy)}" r="${round(10 * k)}" fill="${bg}"/>`,
        hatch(ids, `M${round(sx - 10 * k)} ${round(sy)}A${round(10 * k)} ${round(10 * k)} 0 1 0 ${round(sx + 10 * k)} ${round(sy)}A${round(10 * k)} ${round(10 * k)} 0 1 0 ${round(sx - 10 * k)} ${round(sy)}Z`, { box, color: accent, angle: 0, spacing: 1.8 * k, width: 0.8 * k, outline: 1.3 * k }),
        `<path d="${sunRays}" ${stroke(accent, 1.1)}/>`,
        `<path d="${levelRays}" ${stroke(accent, 0.9)}/>`,
        `<circle cx="${round(ox)}" cy="${round(oy)}" r="${round(2.6 * k)}" fill="${accent}" stroke="${ink}" stroke-width="${round(0.8 * k)}"/>`,
        `<path d="${heading}" ${stroke(ink, 1.1)}/>`,
      ].join("");
    },
  };
}

export const marchEquinox = seasonDrawing(0, "northward");
export const juneSolstice = seasonDrawing(TROPIC, "turns at the northern tropic");
export const septemberEquinox = seasonDrawing(0, "southward");
export const decemberSolstice = seasonDrawing(-TROPIC, "turns at the southern tropic");
