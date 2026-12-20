import { createHash } from "node:crypto";

import { toPng } from "@/lib/certificate/render";
import { loadSharePalette, type SharePalette } from "@/lib/share/palette";

// The site's icon: the stamp mark the header wears beside the name
// (components/site-header.tsx), in its tile. One drawing serves the browser tab
// (app/icon.ts, and /favicon.ico for browsers that ask for it by name), a phone's home
// screen (app/apple-icon.ts) and the web app manifest (app/manifest.ts).

/** Lucide's `stamp` (ISC licence), the icon the header draws, on its 24-unit grid. */
const STAMP_PATHS = [
  "M14 13V8.5C14 7 15 7 15 5a3 3 0 0 0-6 0c0 2 1 2 1 3.5V13",
  "M20 15.5a2.5 2.5 0 0 0-2.5-2.5h-11A2.5 2.5 0 0 0 4 15.5V17a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1z",
  "M5 22h14",
];

/** Raised whenever the drawing changes, so every icon address changes with it. */
const MARK_VERSION = 1;

/**
 * `rounded` is the tile as the header draws it, for a tab and the manifest. `square` fills the
 * image edge to edge, for a home screen that rounds its own corners or masks it to a circle;
 * its stamp stays inside the middle 80%, which every mask keeps.
 */
export type MarkShape = "rounded" | "square";

const round = (value: number) => Math.round(value * 100) / 100;

export function brandMarkSvg({ size, palette, shape }: { size: number; palette: SharePalette; shape: MarkShape }): string {
  const stamp = size * (shape === "rounded" ? 0.625 : 0.56);
  const offset = round((size - stamp) / 2);
  const edge = size / 32;
  const tile =
    shape === "rounded"
      ? `<rect x="${round(edge / 2)}" y="${round(edge / 2)}" width="${round(size - edge)}" height="${round(size - edge)}" rx="${round(size * 0.225)}" fill="url(#tile)" stroke="${palette.markEdge}" stroke-width="${round(edge)}"/>`
      : `<rect width="${size}" height="${size}" fill="url(#tile)"/>`;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">`,
    `<defs><linearGradient id="tile" x1="0" y1="0" x2="0" y2="1">`,
    `<stop offset="0" stop-color="${palette.markTop}"/><stop offset="1" stop-color="${palette.markBottom}"/>`,
    `</linearGradient></defs>`,
    tile,
    `<g transform="translate(${offset} ${offset}) scale(${round(stamp / 24)})" fill="none" stroke="${palette.accent}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">`,
    ...STAMP_PATHS.map((d) => `<path d="${d}"/>`),
    `</g></svg>`,
  ].join("");
}

export async function renderAppIcon(size: number, shape: MarkShape): Promise<ArrayBuffer> {
  const svg = brandMarkSvg({ size, palette: await loadSharePalette(), shape });
  return toPng({
    width: size,
    height: size,
    background: "transparent",
    layers: [{ id: "mark", svg, x: 0, y: 0, width: size, height: size }],
    missingGlyphs: 0,
  });
}

/** The size a browser tab's icon is drawn at, where it cannot be drawn as SVG. */
export const TAB_ICON_SIZE = 32;

/** What iOS asks for; it rounds the corners itself. */
export const APPLE_ICON_SIZE = 180;

export type ManifestIcon = { readonly size: number; readonly purpose: "any" | "maskable" };

export const MANIFEST_ICONS: readonly ManifestIcon[] = [
  { size: 192, purpose: "any" },
  { size: 512, purpose: "any" },
  { size: 512, purpose: "maskable" },
];

export const manifestIconShape = (icon: ManifestIcon): MarkShape => (icon.purpose === "maskable" ? "square" : "rounded");

const iconFile = ({ size, purpose }: ManifestIcon) => `${size}${purpose === "maskable" ? ".maskable" : ""}.png`;

export function appIconVersion(palette: SharePalette): string {
  return createHash("sha256").update(JSON.stringify([MARK_VERSION, palette])).digest("hex").slice(0, 10);
}

export function appIconPath(icon: ManifestIcon, version: string): string {
  return `/api/app-icon/${iconFile(icon)}?v=${version}`;
}

export function parseAppIconFile(file: string): ManifestIcon | null {
  return MANIFEST_ICONS.find((icon) => iconFile(icon) === file) ?? null;
}

/**
 * One PNG as an .ico file: a six-byte header, one sixteen-byte directory entry, then the PNG
 * itself, which every browser since Windows Vista's time reads inside an .ico.
 */
export function icoFromPng(png: ArrayBuffer, size: number): Uint8Array<ArrayBuffer> {
  const header = new DataView(new ArrayBuffer(22));
  header.setUint16(0, 0, true); // reserved
  header.setUint16(2, 1, true); // an icon, not a cursor
  header.setUint16(4, 1, true); // one image
  header.setUint8(6, size >= 256 ? 0 : size);
  header.setUint8(7, size >= 256 ? 0 : size);
  header.setUint8(8, 0); // no palette
  header.setUint8(9, 0); // reserved
  header.setUint16(10, 1, true); // colour planes
  header.setUint16(12, 32, true); // bits per pixel
  header.setUint32(14, png.byteLength, true);
  header.setUint32(18, 22, true); // where the image starts
  const ico = new Uint8Array(22 + png.byteLength);
  ico.set(new Uint8Array(header.buffer), 0);
  ico.set(new Uint8Array(png), 22);
  return ico;
}
