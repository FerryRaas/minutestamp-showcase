import { APPLE_ICON_SIZE, renderAppIcon } from "@/lib/share/icon";

// A phone's home screen: the stamp mark filling the square, since
// iOS rounds the corners itself.

export const size = { width: APPLE_ICON_SIZE, height: APPLE_ICON_SIZE };
export const contentType = "image/png";

export default async function AppleIcon(): Promise<Response> {
  return new Response(await renderAppIcon(APPLE_ICON_SIZE, "square"), { headers: { "Content-Type": contentType } });
}
