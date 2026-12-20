import type { MetadataRoute } from "next";

import { MANIFEST_ICONS, appIconPath, appIconVersion } from "@/lib/share/icon";
import { loadSharePalette } from "@/lib/share/palette";

// The web app manifest: what a phone shows when the site is added
// to its home screen. It opens on the home page, in the browser's own frame.

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const palette = await loadSharePalette();
  const version = appIconVersion(palette);
  return {
    name: "MinuteStamp",
    short_name: "MinuteStamp",
    description: "Pick a day. Pick a minute. Have it stamped.",
    start_url: "/",
    display: "browser",
    background_color: palette.bg,
    theme_color: palette.bg,
    icons: MANIFEST_ICONS.map((icon) => ({
      src: appIconPath(icon, version),
      sizes: `${icon.size}x${icon.size}`,
      type: "image/png",
      purpose: icon.purpose,
    })),
  };
}
