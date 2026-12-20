import type { MetadataRoute } from "next";

import { robotsFor } from "@/lib/seo/crawling";
import { registryIsOpen, siteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return robotsFor({ open: registryIsOpen(), site: siteUrl() });
}
