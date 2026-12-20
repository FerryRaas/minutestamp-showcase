// Copies the font files the certificate renderer needs from the Fontsource packages into
// assets/fonts, with their licences (SIL Open Font License 1.1). The site itself loads
// its fonts through next/font.
//
// Every certificate word is shaped by HarfBuzz (lib/certificate/text), which reads plain
// OpenType. Fontsource ships woff, so each file is unwrapped here into a `.ttf`: a WOFF 1.0
// file is the OpenType tables, each zlib-compressed, behind a directory.
//
// Run: node scripts/copy-certificate-fonts.mjs

import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { inflateSync } from "node:zlib";

const FONTS = [
  ["eb-garamond", ["latin", "latin-ext"], [400, 600]],
  ["jetbrains-mono", ["latin", "latin-ext"], [400, 500]],
  ["inter", ["latin", "latin-ext", "greek"], [500, 600]],
  ["amiri", ["arabic", "latin", "latin-ext"], [400, 700]],
  ["ibm-plex-sans-arabic", ["arabic"], [500, 600]],
];

const out = new URL("../assets/fonts/", import.meta.url);
mkdirSync(out, { recursive: true });
const source = (family) => new URL(`../node_modules/@fontsource/${family}/`, import.meta.url);

/** WOFF 1.0 to the OpenType file it wraps. */
function woffToSfnt(woff) {
  if (woff.toString("ascii", 0, 4) !== "wOFF") throw new Error("not a WOFF 1.0 file");
  const numTables = woff.readUInt16BE(12);
  const tables = Array.from({ length: numTables }, (_, i) => {
    const at = 44 + i * 20;
    const offset = woff.readUInt32BE(at + 4);
    const compressed = woff.readUInt32BE(at + 8);
    const original = woff.readUInt32BE(at + 12);
    const raw = woff.subarray(offset, offset + compressed);
    return { tag: woff.readUInt32BE(at), checksum: woff.readUInt32BE(at + 16), data: compressed < original ? inflateSync(raw) : raw };
  });

  const padded = (length) => (length + 3) & ~3;
  const headerSize = 12 + numTables * 16;
  const sfnt = Buffer.alloc(headerSize + tables.reduce((sum, table) => sum + padded(table.data.length), 0));
  const entrySelector = Math.floor(Math.log2(numTables));
  const searchRange = 2 ** entrySelector * 16;
  sfnt.writeUInt32BE(woff.readUInt32BE(4), 0);
  sfnt.writeUInt16BE(numTables, 4);
  sfnt.writeUInt16BE(searchRange, 6);
  sfnt.writeUInt16BE(entrySelector, 8);
  sfnt.writeUInt16BE(numTables * 16 - searchRange, 10);

  let offset = headerSize;
  tables.forEach((table, i) => {
    const at = 12 + i * 16;
    sfnt.writeUInt32BE(table.tag, at);
    sfnt.writeUInt32BE(table.checksum, at + 4);
    sfnt.writeUInt32BE(offset, at + 8);
    sfnt.writeUInt32BE(table.data.length, at + 12);
    table.data.copy(sfnt, offset);
    offset += padded(table.data.length);
  });
  return sfnt;
}

for (const [family, subsets, weights] of FONTS) {
  for (const subset of subsets) {
    for (const weight of weights) {
      const woff = readFileSync(new URL(`files/${family}-${subset}-${weight}-normal.woff`, source(family)));
      const file = `${family}-${subset}-${weight}.ttf`;
      writeFileSync(new URL(file, out), woffToSfnt(woff));
      console.log(`unwrapped ${file}`);
    }
  }
  copyFileSync(new URL("LICENSE", source(family)), new URL(`${family}-LICENSE.txt`, out));
}
