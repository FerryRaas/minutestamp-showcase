// Which occasions can be offered (until its design exists, an occasion is
// not offered). A list apart from the drawings in index.ts, so that the claim form, which
// runs in the buyer's browser and checks the choice there too, can ask it without carrying
// every design with it. themes.test.ts holds the list to the drawings registered.

export const CLASSIC_THEME = "classic";

/**
 * Every national day draws the same template, named for its occasion:
 * `national-ca-canada-day` and `national-gb-eng-saint-georges-day` alike.
 */
export const NATIONAL_PREFIX = "national-";

/** The occasions with a design of their own, in the batches of M2b.4. */
export const DESIGNED_OCCASIONS: ReadonlySet<string> = new Set([
  // Batch 1.
  "valentines-day",
  "birth",
  "journey",
  "ramadan",
  "eid-al-fitr",
  "eid-al-adha",
  // Batch 2.
  "new-years-day",
  "new-years-eve",
  "christmas-eve",
  "christmas",
  "halloween",
  "leap-day",
  // Batch 3.
  "international-womens-day",
  "saint-patricks-day",
  "nowruz",
  "earth-day",
  "international-workers-day",
  "march-equinox",
  "june-solstice",
  "september-equinox",
  "december-solstice",
  // Batch 4.
  "birthday",
  "first-meeting",
  "engagement",
  "wedding",
  "anniversary",
  "graduation",
  "new-home",
  // Batch 5 (2026-10-12): Thanksgiving, each in its country.
  "thanksgiving-us",
  "thanksgiving-canada",
]);

export function isOccasionOffered(id: string): boolean {
  return id !== CLASSIC_THEME && (DESIGNED_OCCASIONS.has(id) || id.startsWith(NATIONAL_PREFIX));
}
