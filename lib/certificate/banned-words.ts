import type { SiteLanguage } from "@/lib/i18n/languages";

// Invariant 7 in every language the site and its certificates are written in.
// The product registers and records; it never conveys property.

type Matcher = { readonly pattern: RegExp; readonly normalize: (text: string) => string };

const ARABIC_MARKS = /[ً-ٰٟـ]/g;

/** A word alone, not a piece of another: `\b` knows only ASCII letters, and these have accents. */
const whole = (words: string) => new RegExp(`(?<!\\p{L})(?:${words})(?!\\p{L})`, "giu");

/** Chinese and Japanese space no words apart, so a term matches wherever it stands. */
const anywhere = (words: string) => new RegExp(words, "giu");

const MATCHERS: Readonly<Record<SiteLanguage, Matcher>> = {
  en: {
    // Whole words, with their common forms: "owner" conveys what "own" does.
    pattern: /\b(?:own(?:s|ed|er|ers|ership)?|deeds?|titles?|propert(?:y|ies)|investments?|assets?|nfts?)\b/giu,
    normalize: (text) => text,
  },
  ar: {
    // Arabic attaches prefixes such as و and ال to a word, so the roots match anywhere,
    // once diacritics and tatweel are set aside.
    pattern: /يملك|تملك|ملكية|مالك|صك|سند|أصل|استثمار|nfts?/giu,
    normalize: (text) => text.replace(ARABIC_MARKS, ""),
  },
  // French and Spanish: the same words, each in its forms. `own` as an adjective is
  // `propre` and `propio`, as English bans it in "your own name"; `title` is banned whole, as
  // in English, so a page never calls anything a titre or a título; `actif` and `activo` are
  // banned as assets are, so an entry is never called active in those words either.
  fr: {
    pattern: whole(
      "poss[eéè]d\\p{L}*|possession\\p{L}*|propri[eé]t\\p{L}*|propres?|titres?|investi\\p{L}*|placements?|actifs?|patrimoine\\p{L}*|nfts?",
    ),
    normalize: (text) => text,
  },
  es: {
    pattern: whole(
      "pose\\p{L}*|pose[ií]\\p{L}*|posesi[oó]n\\p{L}*|propiedad\\p{L}*|propietari\\p{L}*|due[ñn][oa]s?|propi[oa]s?|t[ií]tulos?|escrituras?|inver(?:si[oó]n|siones|tir|tid)\\p{L}*|activos?|nfts?",
    ),
    normalize: (text) => text,
  },
  // Chinese and Japanese, full-width letters read as ASCII ones. Chinese: to own, the
  // owner and ownership, property and its title and deeds, assets, investment and financial
  // products, the market's word for an NFT (数字藏品), and `自己的` as English bans "own" as
  // an adjective. Japanese likewise, with `登記`, the legal register of property, where
  // Chinese `登记` is the ordinary word for registering; `権利` stays, since the disclosure
  // denies any legal right with it.
  zh: {
    pattern: anywhere("拥有|所有权|所有者|所有人|业主|物主|产权|物权|契约|地契|房契|契据|财产|资产|投资|理财|数字藏品|自己的|nfts?"),
    normalize: (text) => text.normalize("NFKC"),
  },
  ja: {
    pattern: anywhere("所有|保有|持ち主|オーナー|権利書|登記|証書|不動産|財産|資産|投資|アセット|自分の|nfts?"),
    normalize: (text) => text.normalize("NFKC"),
  },
};

/** Every banned word in `text`, in the order it appears, lower-cased and without diacritics. */
export function bannedWordsIn(language: SiteLanguage, text: string): string[] {
  const { pattern, normalize } = MATCHERS[language];
  return [...normalize(text).matchAll(pattern)].map((match) => match[0].toLowerCase());
}
