import { fill } from "@/lib/i18n/copy";
import { PRIVACY_FORM } from "@/lib/i18n/copy/legal";
import { DEFAULT_SITE_LANGUAGE, type SiteLanguage } from "@/lib/i18n/languages";
import { isPricedDate } from "@/lib/pricing/price";
import { minuteIndexToClock } from "@/lib/pricing/minute";
import { parseClockParam } from "@/lib/registry/params";

// A request sent from the privacy page: about a name on an entry,
// the registrant's own or someone else's, or anything else about one's data. Pure, so the
// form and the route read a request the same way. Nothing here decides a request: each is
// kept for the owner to review. What an incomplete request is told is in the language of the
// page it was written on.

export const PRIVACY_REQUEST_KINDS = ["name", "other"] as const;
export type PrivacyRequestKind = (typeof PRIVACY_REQUEST_KINDS)[number];

export const NAME_RELATIONS = ["mine", "someone-else"] as const;
export type NameRelation = (typeof NAME_RELATIONS)[number];

/**
 * Within how many days a request is acted on, as the privacy page promises. Law 25 allows
 * thirty; two is the owner's to confirm.
 */
export const REVIEW_DAYS = 2;

/** How much may be written in the details. */
export const DETAILS_LIMIT = 1000;

export type PrivacyRequest = {
  readonly kind: PrivacyRequestKind;
  /** The entry as `2027-03-14 · 09:41` or a registry number, when one is named. */
  readonly entry: string | null;
  readonly relation: NameRelation | null;
  readonly details: string | null;
  /** Where to answer, if the sender wants an answer. */
  readonly reply: string | null;
};

export type PrivacyRequestResult =
  | { readonly ok: true; readonly request: PrivacyRequest }
  | { readonly ok: false; readonly field: "kind" | "entry" | "relation" | "details" | "reply"; readonly message: string };

const ENTRY_PATH = /\/minute\/(\d{4}-\d{2}-\d{2})\/([^/?#\s]+)/;
const NOTATION = /^(\d{4}-\d{2}-\d{2})\s*(?:·\s*)?(\d{1,2}:\d{2})(?:\s*·\s*#\d{1,4})?$/;
const REGISTRY_NUMBER = /^MS(?:-[A-Z0-9]+)+$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function minuteOf(date: string, clock: string): string | null {
  const minuteIndex = parseClockParam(clock.padStart(5, "0"));
  return isPricedDate(date) && minuteIndex !== null ? `${date} · ${minuteIndexToClock(minuteIndex)}` : null;
}

/** An entry named by its link, its notation (`2027-03-14 · 09:41 · #582`) or its registry number. */
export function parseEntryReference(text: string): string | null {
  const trimmed = text.trim();
  const path = ENTRY_PATH.exec(trimmed);
  if (path !== null) {
    try {
      return minuteOf(path[1], decodeURIComponent(path[2]));
    } catch {
      return null; // A broken escape in the link names no entry.
    }
  }
  const notation = NOTATION.exec(trimmed);
  if (notation !== null) return minuteOf(notation[1], notation[2]);
  const number = trimmed.toUpperCase();
  return REGISTRY_NUMBER.test(number) ? number : null;
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function parsePrivacyRequest(input: Record<string, unknown>, language: SiteLanguage = DEFAULT_SITE_LANGUAGE): PrivacyRequestResult {
  const words = PRIVACY_FORM[language].refused;
  const kind = PRIVACY_REQUEST_KINDS.find((candidate) => candidate === text(input.kind));
  if (kind === undefined) return { ok: false, field: "kind", message: words.kind };

  const entryText = text(input.entry);
  const entry = entryText === "" ? null : parseEntryReference(entryText);
  if ((kind === "name" && entry === null) || (entryText !== "" && entry === null)) {
    return { ok: false, field: "entry", message: words.entry };
  }

  const relation = kind === "name" ? NAME_RELATIONS.find((candidate) => candidate === text(input.relation)) : undefined;
  if (kind === "name" && relation === undefined) return { ok: false, field: "relation", message: words.relation };

  const details = text(input.details);
  if (details.length > DETAILS_LIMIT) return { ok: false, field: "details", message: fill(words.tooLong, { limit: DETAILS_LIMIT }) };
  if (kind === "other" && details === "") return { ok: false, field: "details", message: words.details };

  const reply = text(input.reply);
  if (reply !== "" && !EMAIL.test(reply)) return { ok: false, field: "reply", message: words.reply };

  return {
    ok: true,
    request: { kind, entry, relation: relation ?? null, details: details === "" ? null : details, reply: reply === "" ? null : reply },
  };
}
