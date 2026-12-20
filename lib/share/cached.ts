import { cacheLife } from "next/cache";

import { SHARE_CARD_SIZE } from "@/lib/share/card";
import { loadSharePalette } from "@/lib/share/palette";
import { DEFAULT_SITE_LANGUAGE, type SiteLanguage } from "@/lib/i18n/languages";
import { SITE_CARD_WORDS, siteCardPath, siteCardVersion } from "@/lib/share/site-card";

// The site's link preview as metadata lists it. Its address hashes the colour tokens,
// read from a file, so it is worked out once and cached: it changes only with a deploy.

export type ShareImage = { readonly url: string; readonly width: number; readonly height: number; readonly alt: string };

export async function siteCardImage(language: SiteLanguage = DEFAULT_SITE_LANGUAGE): Promise<ShareImage> {
  "use cache";
  cacheLife("max");
  const url = siteCardPath(siteCardVersion(await loadSharePalette()), language);
  return { url, ...SHARE_CARD_SIZE, alt: SITE_CARD_WORDS[language].alt };
}
