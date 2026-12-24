import type { CertificateLanguage } from "@/lib/certificate/languages";
import { utcToday } from "@/lib/clock";
import { defaultOccasionsConfig } from "@/lib/occasions/catalogue";
import { defaultOccasionOn, occasionsOn } from "@/lib/occasions/resolve";
import { fromDayNumber, toDayNumber } from "@/lib/pricing/date";
import { MINUTES_PER_DAY, minuteIndexToClock } from "@/lib/pricing/minute";
import { dateBandOf, isPricedDate } from "@/lib/pricing/price";
import { parseClockParam } from "@/lib/registry/params";
import type { CalendarDate } from "@/lib/pricing/types";
import type { ClaimRecord, ClaimsSource, HeldMinute, HeldStatus, RecentEntry } from "@/lib/registry/source";

// DEV ONLY. Until M3 a claim can never go active (invariant 5), so every cell would be
// dim. These generated claims light the grid so M1 can be judged, and live only in
// memory: nothing is written to the database. claimsSourceKind() refuses them in
// production.

// Latin, Latin Extended and Arabic names, so every certificate language and the text
// setter's fallbacks can be seen on fake entries.
const NAMES = [
  "M. Okafor", "L. Brandt", "S. Ferreira", "J. Nakamura",
  "R. Haddad", "E. Novak", "A. Lindqvist", "T. Mensah",
  "Łukasz Nowak", "Zoë Brontë",
  "ليلى الحداد", "عمر الخطيب", "سارة وعمر", "عائلة الحداد",
];
/** Recent entries are looked for on the days around today, as real ones would mostly be. */
const RECENT_WINDOW = { before: 30, after: 120 };

/** Occasions a buyer would choose outright, rather than take from the date. */
const CHOSEN_OCCASIONS = [...defaultOccasionsConfig.personal, ...defaultOccasionsConfig.buyerDated].map((occasion) => occasion.id);
const MESSAGES: (string | null)[] = [null, null, null, "For the first morning.", "Still here.", "The minute it began."];

type FakeDay = {
  readonly held: readonly HeldMinute[];
  readonly claims: ReadonlyMap<number, ClaimRecord>;
  readonly activeCount: number;
};

/** FNV-1a: a stable 32-bit seed from a string. */
function seedOf(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** mulberry32: a small deterministic generator, so a date always gets the same claims. */
function generator(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FAKE_REGISTRY_NUMBER = /^MS-DEV-(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})$/;

/** `MS-DEV-20270214-0941`: says where the fake entry sits, so it can be found again. */
function fakeRegistryNumber(date: CalendarDate, minuteIndex: number): string {
  return `MS-DEV-${date.replaceAll("-", "")}-${minuteIndexToClock(minuteIndex).replace(":", "")}`;
}

function pick<T>(items: readonly T[], next: () => number): T {
  return items[Math.floor(next() * items.length)] as T;
}

function generateDay(date: CalendarDate): FakeDay {
  const next = generator(seedOf(date));
  const band = dateBandOf(date);

  // Marquee dates always draw claims; plainer dates are often empty. The rest fill
  // roughly in proportion to prestige, which is how contested dates would look.
  const emptyChance = band === "marquee" ? 0 : band === "notable" ? 0.2 : 0.4;
  if (next() < emptyChance) return { held: [], claims: new Map(), activeCount: 0 };

  const scale = band === "marquee" ? 240 : band === "notable" ? 90 : 40;
  const target = 1 + Math.floor(next() * scale);

  const chosen = new Set<number>();
  while (chosen.size < target) chosen.add(Math.floor(next() * MINUTES_PER_DAY));
  const minuteIndexes = [...chosen].sort((a, b) => a - b);

  // The catalogue's default, not only what is designed yet, so labels show before designs.
  const dateOccasion = defaultOccasionOn(date)?.id ?? null;
  // A national day is never a date's default, so a buyer who wants one chooses it; on a
  // date that has one, some of these claims do, which is how the template is seen at all.
  const nationalDays = occasionsOn(date)
    .filter((occasion) => occasion.country !== null)
    .map((occasion) => occasion.id);

  const drafts = minuteIndexes.map((minuteIndex) => {
    const status: HeldStatus = next() < 0.04 ? "pending" : "active";
    const displayName = pick(NAMES, next);
    const certificateLanguage: CertificateLanguage = /\p{Script=Arabic}/u.test(displayName) && next() < 0.7 ? "ar" : "en";
    const roll = next();
    const occasion =
      roll < 0.25 ? pick(CHOSEN_OCCASIONS, next)
      : roll < 0.45 && nationalDays.length > 0 ? pick(nationalDays, next)
      : dateOccasion;
    const stampedAt = new Date(Date.UTC(2026, 7, 1) + Math.floor(next() * 40 * 86_400_000));
    return {
      minuteIndex,
      status,
      registryNumber: fakeRegistryNumber(date, minuteIndex),
      displayName,
      message: pick(MESSAGES, next),
      moderation: next() < 0.85 ? "approved" : "pending",
      certificateUrl: null,
      stampedAt: stampedAt.toISOString(),
      occasion,
      certificateLanguage,
    };
  });

  const firstActive = drafts
    .filter((draft) => draft.status === "active")
    .reduce<string | null>((earliest, draft) => (earliest === null || draft.stampedAt < earliest ? draft.stampedAt : earliest), null);

  const claims = new Map<number, ClaimRecord>();
  for (const { minuteIndex, ...draft } of drafts) {
    claims.set(minuteIndex, {
      ...draft,
      isFirstOnDate: draft.status === "active" && draft.stampedAt === firstActive,
      // Three in five registrants show their name, from the registry number rather
      // than the generator, so every other fake field stays as it was.
      namePublic: seedOf(draft.registryNumber) % 5 < 3,
      messagePublic: seedOf(draft.registryNumber) % 5 < 2,
    });
  }

  return {
    held: drafts.map(({ minuteIndex, status }) => ({ minuteIndex, status })),
    claims,
    activeCount: drafts.filter((draft) => draft.status === "active").length,
  };
}

export function createFakeClaimsSource(): ClaimsSource {
  const days = new Map<CalendarDate, FakeDay>();
  const dayOf = (date: CalendarDate): FakeDay => {
    const cached = days.get(date);
    if (cached !== undefined) return cached;
    const generated = generateDay(date);
    days.set(date, generated);
    return generated;
  };

  return {
    async heldMinutes(date) {
      return dayOf(date).held;
    },
    async claimedCount(date) {
      return dayOf(date).activeCount;
    },
    async claimedCounts(from, to) {
      const counts = new Map<CalendarDate, number>();
      for (let day = toDayNumber(from); day <= toDayNumber(to); day += 1) {
        const date = fromDayNumber(day);
        const { activeCount } = dayOf(date);
        if (activeCount > 0) counts.set(date, activeCount);
      }
      return counts;
    },
    async heldClaim(date, minuteIndex) {
      return dayOf(date).claims.get(minuteIndex) ?? null;
    },
    async heldAmong(minutes) {
      return minutes.filter(({ date, minuteIndex }) => dayOf(date).claims.has(minuteIndex));
    },
    async entryByRegistryNumber(registryNumber) {
      const match = FAKE_REGISTRY_NUMBER.exec(registryNumber);
      if (match === null) return null;
      const [, year, month, day, hours, minutes] = match;
      const date = `${year}-${month}-${day}`;
      const minuteIndex = parseClockParam(`${hours}:${minutes}`);
      if (!isPricedDate(date) || minuteIndex === null) return null;

      const claim = dayOf(date).claims.get(minuteIndex);
      return claim?.status === "active" ? { date, minuteIndex, claim } : null;
    },
    async recentEntries(limit) {
      const today = toDayNumber(utcToday());
      const entries: RecentEntry[] = [];
      for (let day = today - RECENT_WINDOW.before; day <= today + RECENT_WINDOW.after; day += 1) {
        const date = fromDayNumber(day);
        if (!isPricedDate(date)) continue;
        for (const [minuteIndex, claim] of dayOf(date).claims) {
          if (claim.status === "active") entries.push({ date, minuteIndex, occasion: claim.occasion, stampedAt: claim.stampedAt, name: claim.namePublic && claim.moderation === "approved" ? claim.displayName : null });
        }
      }
      return entries
        .sort((a, b) => b.stampedAt.localeCompare(a.stampedAt) || a.date.localeCompare(b.date) || a.minuteIndex - b.minuteIndex)
        .slice(0, limit);
    },
  };
}
