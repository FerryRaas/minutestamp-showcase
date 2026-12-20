// The minute a photograph was taken, read from the photo itself, in the browser (the finder's
// "from a photo"). The file never leaves the device: only the date and the time come out.
//
// A camera writes the clock it kept at the moment of capture, with no zone, as
// `YYYY:MM:DD HH:MM:SS` in the Exif block (tag 0x9003, DateTimeOriginal). That is the clock of
// the place where it happened, which is what the finder asks for. JPEG and HEIC both carry the
// block, so it is found by its `Exif\0\0` mark rather than by walking either container.

export type PhotoMinute = { readonly date: string; readonly time: string };

/** How much of a file to read: the Exif block sits in the first segments of a photo. */
export const PHOTO_HEAD_BYTES = 262_144;

const TAG_EXIF_IFD = 0x8769;
const TAG_DATE_ORIGINAL = 0x9003;
const TAG_DATE_DIGITIZED = 0x9004;
const TAG_DATE_MODIFIED = 0x0132;
const TYPE_ASCII = 2;

const STAMP = /^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):\d{2}/;

function findExif(bytes: Uint8Array): number {
  const mark = [0x45, 0x78, 0x69, 0x66, 0x00, 0x00];
  const last = bytes.length - mark.length;
  for (let at = 0; at <= last; at++) {
    if (mark.every((byte, i) => bytes[at + i] === byte)) return at + mark.length;
  }
  return -1;
}

/** The ASCII value of each date tag in the directory at `ifd`, by tag, and the Exif pointer. */
function readDirectory(view: DataView, tiff: number, ifd: number, little: boolean): { dates: Map<number, string>; exif: number | null } {
  const dates = new Map<number, string>();
  let exif: number | null = null;
  const at = tiff + ifd;
  if (at < tiff || at + 2 > view.byteLength) return { dates, exif };
  const count = view.getUint16(at, little);
  for (let i = 0; i < count; i++) {
    const entry = at + 2 + i * 12;
    if (entry + 12 > view.byteLength) break;
    const tag = view.getUint16(entry, little);
    const type = view.getUint16(entry + 2, little);
    const length = view.getUint32(entry + 4, little);
    if (tag === TAG_EXIF_IFD) {
      exif = view.getUint32(entry + 8, little);
    } else if ((tag === TAG_DATE_ORIGINAL || tag === TAG_DATE_DIGITIZED || tag === TAG_DATE_MODIFIED) && type === TYPE_ASCII && length >= 19) {
      const start = length <= 4 ? entry + 8 : tiff + view.getUint32(entry + 8, little);
      if (start + length > view.byteLength) continue;
      let text = "";
      for (let j = 0; j < Math.min(length, 19); j++) text += String.fromCharCode(view.getUint8(start + j));
      dates.set(tag, text);
    }
  }
  return { dates, exif };
}

/** The date and the minute a photo was taken, or null when it carries none a person could use. */
export function photoMinute(head: ArrayBuffer): PhotoMinute | null {
  const bytes = new Uint8Array(head);
  const tiff = findExif(bytes);
  if (tiff < 0 || tiff + 8 > bytes.length) return null;
  const view = new DataView(head);
  const order = view.getUint16(tiff, false);
  if (order !== 0x4949 && order !== 0x4d4d) return null;
  const little = order === 0x4949;
  if (view.getUint16(tiff + 2, little) !== 42) return null;

  const first = readDirectory(view, tiff, view.getUint32(tiff + 4, little), little);
  const inner = first.exif === null ? null : readDirectory(view, tiff, first.exif, little);
  const text = inner?.dates.get(TAG_DATE_ORIGINAL) ?? inner?.dates.get(TAG_DATE_DIGITIZED) ?? first.dates.get(TAG_DATE_MODIFIED);
  if (text === undefined) return null;

  const match = STAMP.exec(text);
  if (match === null) return null;
  const [, year, month, day, hour, minute] = match;
  const valid = Number(year) > 0 && Number(month) >= 1 && Number(month) <= 12 && Number(day) >= 1 && Number(day) <= 31 && Number(hour) < 24 && Number(minute) < 60;
  return valid ? { date: `${year}-${month}-${day}`, time: `${hour}:${minute}` } : null;
}
