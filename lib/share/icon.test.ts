import { describe, expect, it } from "vitest";

import {
  MANIFEST_ICONS,
  appIconPath,
  appIconVersion,
  brandMarkSvg,
  icoFromPng,
  parseAppIconFile,
  renderAppIcon,
} from "@/lib/share/icon";
import { loadSharePalette, sharePaletteFrom } from "@/lib/share/palette";

// The site's icon, the header's stamp mark, for a tab, a phone's home screen and the
// web app manifest. Its colours are the --share-* tokens, the dark look's, in every look.

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function pngSize(buffer: ArrayBuffer): { width: number; height: number } {
  expect(Array.from(new Uint8Array(buffer).slice(0, 8))).toEqual(PNG_SIGNATURE);
  const view = new DataView(buffer);
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

describe("the share palette", () => {
  it("reads every colour from the --share-* tokens", async () => {
    const palette = await loadSharePalette();
    expect(palette.bg).toBe("#09090B");
    expect(palette.accent).toBe("#F5B544");
    for (const value of Object.values(palette)) expect(value).toMatch(/^#[0-9A-F]{6}$/);
  });

  it("refuses to draw with a token missing", () => {
    expect(() => sharePaletteFrom({ "share-bg": "#09090B" })).toThrow(/share-cell/);
  });
});

describe("the site's icon", () => {
  it("draws the stamp in the accent, in its tile, in the share colours only", async () => {
    const palette = await loadSharePalette();
    const svg = brandMarkSvg({ size: 32, palette, shape: "rounded" });
    expect(svg).toMatch(/^<svg [^>]*width="32" height="32"/);
    expect(svg).toContain(`stroke="${palette.accent}"`);
    expect(svg.match(/<path /g)).toHaveLength(3);
    const colours = new Set(svg.match(/#[0-9A-Fa-f]{6}\b/g));
    expect([...colours].every((colour) => Object.values(palette).includes(colour))).toBe(true);
    expect(svg).not.toMatch(/NaN|undefined/);
  });

  it("fills the whole square for a home screen, which rounds its own corners", async () => {
    const palette = await loadSharePalette();
    expect(brandMarkSvg({ size: 180, palette, shape: "rounded" })).toMatch(/rx="[1-9]/);
    expect(brandMarkSvg({ size: 180, palette, shape: "square" })).not.toMatch(/rx="[1-9]/);
  });

  it("is drawn as a PNG at each size it is asked for", async () => {
    expect(pngSize(await renderAppIcon(180, "square"))).toEqual({ width: 180, height: 180 });
    expect(pngSize(await renderAppIcon(32, "rounded"))).toEqual({ width: 32, height: 32 });
  });

  it("wraps a PNG as favicon.ico, for browsers that ask for that file by name", () => {
    const png = new Uint8Array([...PNG_SIGNATURE, 1, 2, 3]);
    const ico = icoFromPng(png.buffer, 32);
    const view = new DataView(ico.buffer);
    expect([view.getUint16(0, true), view.getUint16(2, true), view.getUint16(4, true)]).toEqual([0, 1, 1]);
    expect([ico[6], ico[7]]).toEqual([32, 32]);
    expect(view.getUint16(12, true)).toBe(32);
    expect(view.getUint32(14, true)).toBe(png.length);
    expect(view.getUint32(18, true)).toBe(22);
    expect(Array.from(ico.slice(22))).toEqual(Array.from(png));
  });

  it("lists the manifest's icons at addresses that change when the drawing does", async () => {
    const palette = await loadSharePalette();
    const version = appIconVersion(palette);
    expect(version).toMatch(/^[0-9a-f]{10}$/);
    expect(appIconVersion({ ...palette, accent: "#FFFFFF" })).not.toBe(version);
    expect(MANIFEST_ICONS.map((icon) => appIconPath(icon, version))).toEqual([
      `/api/app-icon/192.png?v=${version}`,
      `/api/app-icon/512.png?v=${version}`,
      `/api/app-icon/512.maskable.png?v=${version}`,
    ]);
  });

  it("answers only the files the manifest lists", () => {
    expect(parseAppIconFile("192.png")).toEqual({ size: 192, purpose: "any" });
    expect(parseAppIconFile("512.maskable.png")).toEqual({ size: 512, purpose: "maskable" });
    expect(parseAppIconFile("4096.png")).toBeNull();
    expect(parseAppIconFile("192.maskable.png")).toBeNull();
  });
});
