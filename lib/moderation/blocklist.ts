import { ALLOWED_WORDS, REFUSED_TERMS, RESERVED_TERMS } from "@/lib/moderation/refused-terms";

// The blocklist: what is turned
// away as it is typed, so no person has to read it and no charge is taken for something
// that would only be refused.
//
// It is deliberately narrow. Everything it does not catch still waits for a reader
// (invariant 9), so a miss costs a moment of someone's time, while a false positive turns
// an innocent name away — and real names contain awkward letters (Scunthorpe, Cockburn,
// Assunta). Short terms are therefore matched as whole words only; longer ones are also
// read inside a word, and a term spelled apart is read as one word again.
//
// Configuration, not constants (invariant 10): the terms live in `refused-terms.ts`, where
// they can grow without touching the matcher, and any of the three lists can be replaced
// per call.

export type BlocklistConfig = {
  /** Turned away outright. Whole words when short; spelled apart or swapped when long. */
  readonly refused: readonly string[];
  /** The registry's own voice, which nobody else may wear. */
  readonly reserved: readonly string[];
  /** What spam looks like in a name field: an address, a link, a handle. */
  readonly spam: readonly RegExp[];
  /** Ordinary words that happen to contain a refused term. They are never read into. */
  readonly allowed: readonly string[];
};

export const defaultBlocklistConfig: BlocklistConfig = {
  refused: REFUSED_TERMS,
  reserved: RESERVED_TERMS,
  spam: [
    /https?:\/\//i,
    /\bwww\./i,
    /\b[a-z0-9-]{2,}\.(?:com|net|org|io|ru|xyz|info|shop|link|bio|co|me)\b/i,
    /\S+@\S+\.\S+/,
    /(?:^|\s)@[a-z0-9_.]{2,}/i,
  ],
  allowed: ALLOWED_WORDS,
};

/** Below this, a term is matched as a whole word only, so real names keep their letters. */
const READ_INSIDE_A_WORD_FROM = 5;

const SWAPS: Readonly<Record<string, string>> = { "@": "a", "4": "a", "0": "o", "1": "i", "3": "e", "5": "s", "7": "t", $: "s", "|": "i" };

/** Kana's voicing marks, which make a different letter rather than decorate one: `ガ` is not `カ`. */
const KANA_VOICING = /[\u3099\u309a]/u;

/**
 * Lowercased, stripped of the marks and stretching that hide a word, with the usual letter
 * swaps undone. Punctuation becomes space, so `S.C.A.M` reads as four letters, not one word.
 * Since M7.24 full-width letters and half-width kana are read as their usual forms first, and
 * kana keep their voicing marks, which the other marks' stripping would take.
 */
export function normalizeForMatching(text: string): string {
  const swapped = [...text.normalize("NFKC").toLowerCase().normalize("NFD")]
    .map((character) => SWAPS[character] ?? character)
    .join("");
  return swapped
    .replace(/\p{M}/gu, (mark) => (KANA_VOICING.test(mark) ? mark : ""))
    .normalize("NFC")
    .replace(/[ـ‌‍]+/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Chinese and Japanese, which space no words apart: a term in them is read wherever it stands. */
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;

export type BlockedReason = "refused" | "spam" | "reserved";

/**
 * A word spelled apart, read as one word again: `m o r o n`, once its punctuation has
 * become space, is a run of single letters, and nothing else is. Only such runs are joined.
 * Squeezing the whole text instead would invent words across the gaps between real ones —
 * `Tim Oronsay` would read as an insult.
 */
function spelledApart(words: readonly string[]): string[] {
  const runs: string[] = [];
  let run = "";
  const end = () => {
    if ([...run].length > 1) runs.push(run);
    run = "";
  };
  for (const word of words) {
    if ([...word].length === 1) run += word;
    else end();
  }
  end();
  return runs;
}

function matches(terms: readonly string[], text: string, allowed: ReadonlySet<string>): boolean {
  const words = text.split(" ").filter((word) => word.length > 0);
  const readable = [...words, ...spelledApart(words)];
  return terms.some((raw) => {
    const term = normalizeForMatching(raw);
    if (term.length === 0) return false;
    // A term of several words is only ever read as written, across the text.
    if (term.includes(" ")) return text.includes(term);
    // A Chinese or Japanese term, whatever its length, once the allowed words it sits in are
    // set aside: `バカンス` keeps `バカ` from being read into it.
    if (UNSPACED.test(term)) {
      return readable.some((word) => [...allowed].filter((known) => UNSPACED.test(known)).reduce((rest, known) => rest.replaceAll(known, " "), word).includes(term));
    }
    const inside = [...term].length >= READ_INSIDE_A_WORD_FROM;
    return readable.some((word) => {
      if (word === term) return true;
      return inside && !allowed.has(word) && word.includes(term);
    });
  });
}

/** Why this cannot be entered, or null when there is no reason. */
export function blockedReason(text: string, config: BlocklistConfig = defaultBlocklistConfig): BlockedReason | null {
  const normalized = normalizeForMatching(text);
  const allowed = new Set(config.allowed.map(normalizeForMatching));
  if (matches(config.refused, normalized, allowed)) return "refused";
  // Spam is read in the text as written: an address survives no normalising.
  if (config.spam.some((pattern) => pattern.test(text))) return "spam";
  if (matches(config.reserved, normalized, allowed)) return "reserved";
  return null;
}
