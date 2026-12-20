import { inflateSync } from "node:zlib";

// WOFF 1.0 to the OpenType file it wraps, for HarfBuzz, which reads plain OpenType: the
// tables, each zlib-compressed, behind a directory. The certificate's own fonts are unwrapped
// once by scripts/copy-certificate-fonts.mjs and kept as TTF; the Chinese and Japanese ones
// run to megabytes, so they stay in their packages and each slice is unwrapped here
// when a drawing first needs it.

export function woffToSfnt(woff: Uint8Array): Uint8Array {
  const view = Buffer.from(woff.buffer, woff.byteOffset, woff.byteLength);
  if (view.toString("ascii", 0, 4) !== "wOFF") throw new Error("not a WOFF 1.0 file");
  const numTables = view.readUInt16BE(12);
  const tables = Array.from({ length: numTables }, (_, index) => {
    const at = 44 + index * 20;
    const offset = view.readUInt32BE(at + 4);
    const compressed = view.readUInt32BE(at + 8);
    const original = view.readUInt32BE(at + 12);
    const raw = view.subarray(offset, offset + compressed);
    return { tag: view.readUInt32BE(at), checksum: view.readUInt32BE(at + 16), data: compressed < original ? inflateSync(raw) : raw };
  });

  const padded = (length: number) => (length + 3) & ~3;
  const headerSize = 12 + numTables * 16;
  const sfnt = Buffer.alloc(headerSize + tables.reduce((sum, table) => sum + padded(table.data.length), 0));
  const entrySelector = Math.floor(Math.log2(numTables));
  const searchRange = 2 ** entrySelector * 16;
  sfnt.writeUInt32BE(view.readUInt32BE(4), 0);
  sfnt.writeUInt16BE(numTables, 4);
  sfnt.writeUInt16BE(searchRange, 6);
  sfnt.writeUInt16BE(entrySelector, 8);
  sfnt.writeUInt16BE(numTables * 16 - searchRange, 10);

  let offset = headerSize;
  tables.forEach((table, index) => {
    const at = 12 + index * 16;
    sfnt.writeUInt32BE(table.tag, at);
    sfnt.writeUInt32BE(table.checksum, at + 4);
    sfnt.writeUInt32BE(offset, at + 8);
    sfnt.writeUInt32BE(table.data.length, at + 12);
    table.data.copy(sfnt, offset);
    offset += padded(table.data.length);
  });
  return sfnt;
}
