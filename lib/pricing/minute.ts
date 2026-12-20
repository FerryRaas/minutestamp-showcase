const CLOCK = /^([0-9]{2}):([0-9]{2})$/;

export const MINUTES_PER_DAY = 1440;

export function isValidMinuteIndex(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value < MINUTES_PER_DAY;
}

/** `581` -> `"09:41"`. The display ordinal `#582` belongs to the UI, not here. */
export function minuteIndexToClock(minuteIndex: number): string {
  if (!isValidMinuteIndex(minuteIndex)) {
    throw new RangeError(`minute_index must be an integer in 0..1439, received ${minuteIndex}`);
  }
  const hours = String(Math.floor(minuteIndex / 60)).padStart(2, "0");
  const minutes = String(minuteIndex % 60).padStart(2, "0");
  return `${hours}:${minutes}`;
}

/** `"09:41"` -> `581`. 24-hour clock only. */
export function clockToMinuteIndex(clock: string): number {
  const match = CLOCK.exec(clock);
  if (match === null) {
    throw new RangeError(`expected a 24-hour HH:MM clock time, received ${JSON.stringify(clock)}`);
  }
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) {
    throw new RangeError(`expected a 24-hour HH:MM clock time, received ${JSON.stringify(clock)}`);
  }
  return hours * 60 + minutes;
}
