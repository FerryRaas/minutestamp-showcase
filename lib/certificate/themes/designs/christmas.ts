import { alongBand, hatch, idSequence, medallion, pathOf, pinePoints, polar, rotate, round, starPoints, type Point } from "@/lib/certificate/themes/engrave";
import type { ThemeDrawing } from "@/lib/certificate/themes/types";

// Christmas: a star-topped tree hung with baubles and garland, gifts at
// its foot; a band of holly sprigs.

/** A holly leaf from its stalk at (x, y), pointing along `degrees`, spined along both edges. */
function hollyLeaf(x: number, y: number, length: number, degrees: number): Point[] {
  const half = length * 0.3;
  const edge = (side: 1 | -1) =>
    [1, 2, 3, 4, 5].map((i): Point => {
      const along = (length * i) / 6;
      const swell = half * Math.sin((Math.PI * i) / 6);
      return [x + along, y + side * swell * (i % 2 === 1 ? 1.25 : 0.72)];
    });
  const outline: Point[] = [[x, y], ...edge(1), [x + length, y], ...edge(-1).reverse()];
  return outline.map((point) => rotate(point, [x, y], degrees));
}

export const christmas: ThemeDrawing = {
  band: (frame) => {
    const { band, palette } = frame;
    const f = band / 24;
    return alongBand(frame, 40 * f, (x, y, vertical) => {
      const turn = vertical ? 90 : 0;
      const leaves = [200 + turn, -20 + turn]
        .map((degrees) => `<path d="${pathOf(hollyLeaf(x, y, 11 * f, degrees))}" fill="${palette.ink}"/>`)
        .join("");
      const berries = [[-1.6, 1.4], [1.6, 1.4], [0, -1.2]]
        .map(([dx, dy]) => {
          const [bx, by] = vertical ? [x + dy * f, y + dx * f] : [x + dx * f, y + dy * f];
          return `<circle cx="${round(bx)}" cy="${round(by)}" r="${round(1.7 * f)}" fill="${palette.accent}"/>`;
        })
        .join("");
      return leaves + berries;
    });
  },

  emblem: ({ cx, cy, r, palette }) => {
    const k = r / 108;
    const ids = idSequence("christmas-");
    const { accent, ink, bg } = palette;
    const box = { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r };
    const X = (x: number) => round(cx + x * k);
    const Y = (y: number) => round(cy + y * k);
    const stroke = (color: string, width: number) => `stroke="${color}" stroke-width="${round(width * k)}" stroke-linecap="round" stroke-linejoin="round" fill="none"`;

    const tree = pathOf(pinePoints(cx, cy + 46 * k, 96 * k, 84 * k, 4));
    const treeClip = ids();
    const garland = [
      `M${X(-14)} ${Y(-24)}Q${X(0)} ${Y(-16)} ${X(15)} ${Y(-30)}`,
      `M${X(-24)} ${Y(-2)}Q${X(2)} ${Y(8)} ${X(26)} ${Y(-10)}`,
      `M${X(-34)} ${Y(22)}Q${X(-2)} ${Y(34)} ${X(36)} ${Y(12)}`,
    ].join("");
    const baubles: readonly Point[] = [[-6, -34], [9, -14], [-16, -8], [16, 6], [-24, 10], [4, 20], [26, 28], [-12, 32]];

    // The star: five points over a glory of short rays.
    const starAt: Point = [cx, cy - 58 * k];
    const glory = Array.from({ length: 10 }, (_, i) => {
      const [x1, y1] = polar(starAt[0], starAt[1], 13 * k, 18 + i * 36);
      const [x2, y2] = polar(starAt[0], starAt[1], 19 * k, 18 + i * 36);
      return `M${round(x1)} ${round(y1)}L${round(x2)} ${round(y2)}`;
    }).join("");
    const star = pathOf(starPoints(starAt[0], starAt[1], 11 * k, 4.6 * k, 5));

    // Gifts at the foot: box, lid, ribbon and bow.
    const gift = (x: number, top: number, w: number, h: number) => {
      const body = `M${X(x)} ${Y(top + 3)}L${X(x + w)} ${Y(top + 3)}L${X(x + w)} ${Y(top + h)}L${X(x)} ${Y(top + h)}Z`;
      const lid = `M${X(x - 1.5)} ${Y(top)}L${X(x + w + 1.5)} ${Y(top)}L${X(x + w + 1.5)} ${Y(top + 4)}L${X(x - 1.5)} ${Y(top + 4)}Z`;
      const mid = x + w / 2;
      return [
        `<path d="${body}" fill="${bg}"/>`,
        hatch(ids, body, { box, color: ink, angle: 45, spacing: 2.4 * k, width: 0.55 * k }),
        `<path d="${body}" ${stroke(ink, 1.1)}/>`,
        `<path d="${lid}" fill="${bg}" stroke="${ink}" stroke-width="${round(1.1 * k)}" stroke-linejoin="round"/>`,
        `<rect x="${X(mid - 1.8)}" y="${Y(top)}" width="${round(3.6 * k)}" height="${round(h * k)}" fill="${accent}"/>`,
        `<path d="M${X(mid)} ${Y(top)}c${round(-6 * k)} ${round(-6 * k)} ${round(-9 * k)} ${round(1 * k)} 0 0c${round(6 * k)} ${round(-6 * k)} ${round(9 * k)} ${round(1 * k)} 0 0" ${stroke(accent, 1.3)}/>`,
      ].join("");
    };

    return [
      medallion(cx, cy, r, accent, palette.faint),
      `<path d="${tree}" fill="${bg}"/>`,
      hatch(ids, tree, { box, color: ink, angle: 62, spacing: 2.6 * k, width: 0.6 * k }),
      `<clipPath id="${treeClip}"><path d="${tree}"/></clipPath>`,
      `<g clip-path="url(#${treeClip})">`,
      `<path d="${garland}" ${stroke(bg, 3.2)}/>`,
      `<path d="${garland}" ${stroke(accent, 0.9)} stroke-dasharray="${round(0.2 * k)} ${round(2.4 * k)}"/>`,
      `</g>`,
      `<path d="${tree}" ${stroke(ink, 1.4)}/>`,
      baubles.map(([x, y]) => `<circle cx="${X(x)}" cy="${Y(y)}" r="${round(3.1 * k)}" fill="${accent}" stroke="${ink}" stroke-width="${round(0.8 * k)}"/><circle cx="${X(x - 1)}" cy="${Y(y - 1)}" r="${round(0.8 * k)}" fill="${bg}"/>`).join(""),
      `<path d="${glory}" ${stroke(accent, 1)}/>`,
      `<path d="${star}" fill="${bg}"/>`,
      hatch(ids, star, { box, color: accent, angle: -45, spacing: 2.2 * k, width: 0.7 * k, outline: 1.3 * k }),
      gift(-34, 40, 20, 16),
      gift(12, 44, 24, 12),
      `<path d="M${X(-62)} ${Y(56)}L${X(62)} ${Y(56)}" ${stroke(ink, 1.2)}/>`,
    ].join("");
  },
};
