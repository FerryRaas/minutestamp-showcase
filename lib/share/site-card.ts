import { hanFormsOfLanguage } from "@/lib/certificate/text/han";
import { createHash } from "node:crypto";

import { toPng, type Composition } from "@/lib/certificate/render";
import { DEFAULT_SITE_LANGUAGE, SITE_LANGUAGE_DIRECTION, SITE_LANGUAGES, type SiteLanguage } from "@/lib/i18n/languages";
import { minuteIndexToClock } from "@/lib/pricing/minute";
import type { CalendarDate } from "@/lib/pricing/types";
import { composeGridCard } from "@/lib/share/card";
import { loadSharePalette, type SharePalette } from "@/lib/share/palette";

// The home page's link preview, which every page without its own
// inherits: the headline, the notation's own example under it, and a day's grid with that
// minute lit. No names, no counts: it shows what a claim is, not anyone's. In
// each of the site's languages: `home.png` in English, `home.ar.png` in Arabic, whose grid
// reads from the right as its page's does, and `home.fr.png` and `home.es.png`.

/** Bump when the drawing changes; the colours are hashed in on their own. */
const SITE_CARD_VERSION = 1;

/** The notation's own example: `2027-03-14 · 09:41 · #582`. */
export const SITE_CARD_MINUTE: { readonly date: CalendarDate; readonly minuteIndex: number } = { date: "2027-03-14", minuteIndex: 581 };

const CLOCK = minuteIndexToClock(SITE_CARD_MINUTE.minuteIndex);

/** The home page's headline, and the picture described for a reader who cannot see it. */
export const SITE_CARD_WORDS: Readonly<Record<SiteLanguage, { readonly headline: string; readonly alt: string }>> = {
  en: { headline: "Claim the minute it happened.", alt: `A day's 1440 minutes as a grid, with ${CLOCK} lit` },
  ar: { headline: "سجِّل الدقيقة التي حدث فيها ما لا يُنسى.", alt: `دقائق اليوم الـ1440 في شبكة، والدقيقة ${CLOCK} مضاءة فيها` },
  fr: { headline: "Enregistrez la minute où c'est arrivé.", alt: `Les 1440 minutes d'une journée en grille, avec ${CLOCK} allumée` },
  es: { headline: "Registra el minuto en que ocurrió.", alt: `Los 1440 minutos de un día en una cuadrícula, con ${CLOCK} iluminado` },
  zh: { headline: "登记它发生的那一分钟。", alt: `一天的 1440 分钟排成网格，${CLOCK} 亮起` },
  ja: { headline: "その出来事が起きた1分を登録する。", alt: `1日の1440分を並べたグリッド。${CLOCK}が灯っている` },
};

export function siteCardVersion(palette: SharePalette): string {
  return createHash("sha256").update(JSON.stringify([SITE_CARD_VERSION, palette])).digest("hex").slice(0, 10);
}

function fileFor(language: SiteLanguage): string {
  return language === DEFAULT_SITE_LANGUAGE ? "home.png" : `home.${language}.png`;
}

export function siteCardPath(version: string, language: SiteLanguage = DEFAULT_SITE_LANGUAGE): string {
  return `/api/site-card/${fileFor(language)}?v=${version}`;
}

/** The language a file of this address is drawn in, or null for no such file. */
export function parseSiteCardFile(file: string): SiteLanguage | null {
  return SITE_LANGUAGES.find((language) => fileFor(language) === file) ?? null;
}

export async function composeSiteCard(palette: SharePalette, language: SiteLanguage = DEFAULT_SITE_LANGUAGE): Promise<Composition> {
  const { date, minuteIndex } = SITE_CARD_MINUTE;
  return composeGridCard(
    {
      title: SITE_CARD_WORDS[language].headline,
      direction: SITE_LANGUAGE_DIRECTION[language],
      han: hanFormsOfLanguage(language),
      detail: [
        { text: `${date} · ` },
        { text: minuteIndexToClock(minuteIndex), weight: "bold", color: palette.text },
        { text: ` · #${minuteIndex + 1}`, color: palette.accent },
      ],
      detailTypeface: "mono",
      claimed: [minuteIndex],
      marked: minuteIndex,
    },
    palette,
  );
}

export async function renderSiteCard(language: SiteLanguage = DEFAULT_SITE_LANGUAGE): Promise<ArrayBuffer> {
  return toPng(await composeSiteCard(await loadSharePalette(), language));
}
