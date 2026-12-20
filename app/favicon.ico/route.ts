import { TAB_ICON_SIZE, icoFromPng, renderAppIcon } from "@/lib/share/icon";

// GET /favicon.ico: the tab icon for browsers and readers that ask for this file by name
// rather than read the page's icon links.

export async function GET(): Promise<Response> {
  const ico = icoFromPng(await renderAppIcon(TAB_ICON_SIZE, "rounded"), TAB_ICON_SIZE);
  return new Response(ico, {
    headers: { "Content-Type": "image/x-icon", "Cache-Control": "public, max-age=86400" },
  });
}
