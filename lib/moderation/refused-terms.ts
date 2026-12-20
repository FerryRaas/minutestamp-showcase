// The terms a name or a message may not contain.
//
// This is a short, mild sample for the public repository. The list the live site uses is
// private: publishing it would show what slips past it. The matcher and its rules are the
// real ones, and the sample has a term for each of them.
//
// It is kept apart from the matcher so that it can grow without anyone touching the code
// that reads it. Two rules apply to every term:
//
// 1. **Unambiguous.** If a term is also an ordinary word, a surname, or a place, it is not
//    here. Everything left out still reaches a reader (invariant 9): a miss costs a moment
//    of someone's time, a false positive turns away a real person and their entry.
// 2. **No plural for a term of five letters or more.** The matcher reads those inside a
//    word. Shorter terms match whole words only, so those need their plural spelled out.

const ENGLISH = ["moron", "scoundrel", "twit", "twits", "utter fool"];

/** Marks, tatweel and the alef forms are normalised away, so each is written plainly once. */
const ARABIC = ["احمق", "وغد"];

/** Accents are normalised away by the matcher. */
const FRENCH = ["cretin"];

const SPANISH = ["idiota"];

/** Chinese and Japanese space no words apart, so a term is read wherever it stands. */
const CHINESE = ["笨蛋"];

const JAPANESE = ["バカ"];

export const REFUSED_TERMS: readonly string[] = [...ENGLISH, ...ARABIC, ...FRENCH, ...SPANISH, ...CHINESE, ...JAPANESE];

/**
 * Ordinary words that contain a refused term, and are therefore never read into: the
 * Scunthorpe problem, which the whole-word rule solves for short terms and nothing solves
 * for long ones. Each has its collision written beside it.
 */
export const ALLOWED_WORDS: readonly string[] = [
  "oxymoron",    // moron
  "moronobu",    // moron: Hishikawa Moronobu, the printmaker
  "バカンス",     // バカ: a holiday, from the French
];

/** The registry's own voice, which nobody else may wear. */
export const RESERVED_TERMS: readonly string[] = [
  "minutestamp",
  "minute stamp",
  "admin",
  "administrator",
  "moderator",
  "the registry",
  "official",
  "support team",
  "site owner",
];
