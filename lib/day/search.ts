import { MINUTES_PER_DAY } from "@/lib/pricing/minute";

const ORDINAL = /^#?(\d{1,4})$/;
const TIME = /^(\d{1,2})[:.,](\d{2})$/;

/**
 * The minute index a search box query points at, or null. A number on its own is the
 * ordinal, 1 to 1440, with or without a leading `#`. A 24-hour time needs a separator:
 * `09:41`, `9.41`, or `9,41` for keypads that offer a comma.
 */
export function parseMinuteQuery(query: string): number | null {
  const trimmed = query.trim();

  const ordinal = ORDINAL.exec(trimmed);
  if (ordinal !== null) {
    const position = Number(ordinal[1]);
    return position >= 1 && position <= MINUTES_PER_DAY ? position - 1 : null;
  }

  const time = TIME.exec(trimmed);
  if (time !== null) {
    const hours = Number(time[1]);
    const minutes = Number(time[2]);
    return hours <= 23 && minutes <= 59 ? hours * 60 + minutes : null;
  }

  return null;
}
