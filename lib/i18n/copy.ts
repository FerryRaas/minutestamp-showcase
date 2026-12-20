import { INTL_LOCALE, type SiteLanguage } from "@/lib/i18n/languages";

// The site's words in each of its languages. Each part of the site
// keeps its words in one module under lib/i18n/copy, English and Arabic side by side, so the
// banned-word test reads every one of them and a key missing from Arabic fails to compile.
//
// Words are plain strings. A value that varies is a `{placeholder}`, filled by `fill`; a
// piece that is a link or bold is `<name>…</name>`, set by the RichText component; and a
// count that changes the words is a set of plural forms, chosen by `plural`. So the words
// stay data, and the code decides nothing about grammar.

export type CopyTree = { readonly [key: string]: string | readonly string[] | CopyTree };

export type Copy<T extends CopyTree> = Readonly<Record<SiteLanguage, T>>;

/**
 * One part of the site's words, keyed by language: English first, whose shape every other
 * language must say in full. A language that joins the site is a key here, and a missing word
 * in it fails to compile. While French and Spanish went out batch by batch, and
 * Chinese and Japanese, English stood in for a part not yet written in them; since
 * each one's last batch every part says every word in every language again.
 */
export function defineCopy<T extends CopyTree>(
  copy: { readonly en: T } & { readonly [Language in Exclude<SiteLanguage, "en">]: NoInfer<T> },
): Copy<T> {
  return copy;
}

/**
 * `$6`, `#582` or `2027-03-14`, kept whole and left to right inside an Arabic line.
 * After an Arabic word, Western digits read as Arabic numbers, which a `$`, a `#` or a
 * hyphen does not hold to; the isolate around them does. Invisible, and harmless in English.
 */
export function ltr(text: string): string {
  return `\u2066${text}\u2069`;
}

/** The comma between two parts a page composes: `، ` in Arabic, `，` in Chinese, `、` in Japanese. */
export function listComma(language: SiteLanguage): string {
  return LIST_COMMAS[language];
}

const LIST_COMMAS: Readonly<Record<SiteLanguage, string>> = { en: ", ", ar: "، ", fr: ", ", es: ", ", zh: "，", ja: "、" };

/** `Enter a date between {start} and {end}.` with its values in place. */
export function fill(template: string, values: Readonly<Record<string, string | number>>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => (key in values ? String(values[key]) : whole));
}

/**
 * The forms a count takes. English needs `one` and `other`; Arabic also `zero`, `two`,
 * `few` (3 to 10) and `many` (11 to 99). French counts 0 and 1 as `one`; French and Spanish
 * say `many` of a million and more. A form left out falls back to `other`.
 */
export type PluralForms = {
  readonly zero?: string;
  readonly one?: string;
  readonly two?: string;
  readonly few?: string;
  readonly many?: string;
  readonly other: string;
};

const pluralRules = new Map<SiteLanguage, Intl.PluralRules>();

/** The form `count` takes in `language`, with `{count}` filled. */
export function plural(language: SiteLanguage, count: number, forms: PluralForms): string {
  let rules = pluralRules.get(language);
  if (rules === undefined) {
    rules = new Intl.PluralRules(INTL_LOCALE[language]);
    pluralRules.set(language, rules);
  }
  const category = rules.select(count) as keyof PluralForms;
  return fill(forms[category] ?? forms.other, { count });
}

/** Every string in a tree of words, with where it sits, for the tests. */
export function stringsIn(tree: CopyTree | readonly string[] | string, path = ""): { path: string; text: string }[] {
  if (typeof tree === "string") return [{ path, text: tree }];
  if (Array.isArray(tree)) return tree.flatMap((text: string, index) => stringsIn(text, `${path}[${index}]`));
  return Object.entries(tree as CopyTree).flatMap(([key, value]) => stringsIn(value, path === "" ? key : `${path}.${key}`));
}
