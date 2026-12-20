import { describe, expect, it } from "vitest";

import { photoMinute } from "@/lib/home/photo-time";

// A minimal photo: a JPEG start, an APP1 Exif block, and a TIFF with the Exif directory
// holding DateTimeOriginal (and, optionally, a modified date in the first directory).
function photo(options: { original?: string; modified?: string; little?: boolean }): ArrayBuffer {
  const little = options.little ?? true;
  const ascii = (text: string) => [...text].map((c) => c.charCodeAt(0)).concat(0);
  const u16 = (n: number) => (little ? [n & 255, n >> 8] : [n >> 8, n & 255]);
  const u32 = (n: number) => (little ? [n & 255, (n >> 8) & 255, (n >> 16) & 255, n >> 24] : [n >> 24, (n >> 16) & 255, (n >> 8) & 255, n & 255]);
  const entry = (tag: number, type: number, count: number, value: number) => [...u16(tag), ...u16(type), ...u32(count), ...u32(value)];

  const ifd0Entries = (options.modified ? 2 : 1) * 12;
  const ifd0Size = 2 + ifd0Entries + 4;
  const exifOffset = 8 + ifd0Size;
  const exifSize = 2 + 12 + 4;
  const dateAt = exifOffset + exifSize;
  const modifiedAt = dateAt + 20;

  const ifd0 = [
    ...u16(options.modified ? 2 : 1),
    ...entry(0x8769, 4, 1, exifOffset),
    ...(options.modified ? entry(0x0132, 2, 20, modifiedAt) : []),
    ...u32(0),
  ];
  const exif = [...u16(1), ...entry(0x9003, 2, 20, dateAt), ...u32(0)];
  const body = [
    ...(little ? [0x49, 0x49] : [0x4d, 0x4d]),
    ...u16(42),
    ...u32(8),
    ...ifd0,
    ...exif,
    ...(options.original === undefined ? new Array<number>(20).fill(0) : ascii(options.original)),
    ...(options.modified ? ascii(options.modified) : []),
  ];
  return new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0, 0, 0x45, 0x78, 0x69, 0x66, 0, 0, ...body]).buffer;
}

describe("photoMinute", () => {
  it("reads the capture time as the clock of the place, in either byte order", () => {
    expect(photoMinute(photo({ original: "2019:06:03 14:20:41", little: true }))).toEqual({ date: "2019-06-03", time: "14:20" });
    expect(photoMinute(photo({ original: "2019:06:03 14:20:41", little: false }))).toEqual({ date: "2019-06-03", time: "14:20" });
  });

  it("falls back to the modified date only when no capture time is written", () => {
    expect(photoMinute(photo({ original: undefined, modified: "2020:01:02 03:04:05" }))).toBeNull();
    expect(photoMinute(photo({ original: "2019:06:03 14:20:41", modified: "2020:01:02 03:04:05" }))).toEqual({ date: "2019-06-03", time: "14:20" });
  });

  it("returns nothing for a file without Exif, or with an impossible time", () => {
    expect(photoMinute(new Uint8Array([1, 2, 3, 4]).buffer)).toBeNull();
    expect(photoMinute(photo({ original: "0000:00:00 00:00:00" }))).toBeNull();
    expect(photoMinute(photo({ original: "2019:06:03 25:20:41" }))).toBeNull();
  });
});
