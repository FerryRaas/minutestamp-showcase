import { readFileSync } from "node:fs";

import type { NextConfig } from "next";

import { SECURITY_HEADERS } from "./lib/security-headers";

// The certificate renderer reads these at runtime by paths the tracer cannot see (the
// font file name is a variable), so they must be listed for the server bundle. The text
// setter's HarfBuzz loads its WebAssembly beside its own module, which is why harfbuzzjs
// stays outside the bundle and its .wasm is listed too. Since M7.24 Chinese and Japanese
// come from their packages in slices (lib/certificate/text/han.ts): each package's list of
// which letters each slice holds, and each numbered slice by name, only in the weights the
// certificate draws. Each brings its WOFF2 twin into the trace as well, which no exclusion
// takes back out: about 55 MB in all, of a function that stays far under Vercel's limit.
const HAN_FONTS = [
  ["noto-serif-sc", [400, 600]],
  ["noto-serif-jp", [400, 600]],
  ["noto-sans-sc", [500, 600]],
  ["noto-sans-jp", [500, 600]],
] as const;

function hanFontFiles(): string[] {
  return HAN_FONTS.flatMap(([family, weights]) => {
    const index = `./node_modules/@fontsource/${family}/unicode.json`;
    const slices = Object.keys(JSON.parse(readFileSync(index, "utf8")) as Record<string, string>).flatMap((name) => /^\[(\d+)\]$/.exec(name)?.[1] ?? []);
    return [index, ...weights.flatMap((weight) => slices.map((slice) => `./node_modules/@fontsource/${family}/files/${family}-${slice}-${weight}-normal.woff`))];
  });
}

const CERTIFICATE_ASSETS = [
  "./assets/fonts/*.ttf",
  "./design/tokens.css",
  "./design/flag-colours.css",
  "./node_modules/harfbuzzjs/dist/harfbuzz.wasm",
  ...hanFontFiles(),
];

// The icon reads only the colour tokens (lib/share/palette.ts).
const TOKEN_FILES = ["./design/tokens.css", "./design/flag-colours.css"];

const nextConfig: NextConfig = {
  // Enables `use cache`, which the read layer relies on (lib/registry/cached.ts).
  cacheComponents: true,
  serverExternalPackages: ["harfbuzzjs"],
  // On every response (lib/security-headers.ts).
  headers: () => [{ source: "/:path*", headers: [...SECURITY_HEADERS] }],
  outputFileTracingIncludes: {
    "/api/certificate/*": CERTIFICATE_ASSETS,
    "/api/private-certificate/*": CERTIFICATE_ASSETS,
    // The preview before paying and a gift's card draw a name too.
    "/api/certificate-preview": CERTIFICATE_ASSETS,
    "/api/gift-card/*": CERTIFICATE_ASSETS,
    "/api/minute-card/*/*": CERTIFICATE_ASSETS,
    "/api/sample-certificate/*": CERTIFICATE_ASSETS,
    "/api/occasion-coin/*": CERTIFICATE_ASSETS,
    "/api/dev/text": CERTIFICATE_ASSETS,
    "/api/dev/certificate": CERTIFICATE_ASSETS,
    // The link previews set words, so they need the fonts as well.
    "/api/day-card/*": CERTIFICATE_ASSETS,
    "/api/site-card/*": CERTIFICATE_ASSETS,
    "/api/app-icon/*": TOKEN_FILES,
    "/favicon.ico": TOKEN_FILES,
    "/icon": TOKEN_FILES,
    "/apple-icon": TOKEN_FILES,
    "/manifest.webmanifest": TOKEN_FILES,
  },
};

export default nextConfig;
