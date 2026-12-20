import type { MetadataRoute } from "next";

import { getRecentEntries } from "@/lib/registry/cached";
import { SITEMAP_ENTRIES, sitemapFor } from "@/lib/seo/crawling";
import { registryIsOpen, siteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const open = registryIsOpen();
  const entries = open ? await getRecentEntries(SITEMAP_ENTRIES) : [];
  return sitemapFor({ open, site: siteUrl(), entries });
}
