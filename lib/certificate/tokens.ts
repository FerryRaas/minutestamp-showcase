/**
 * The colour tokens the classic certificate draws with, all from design/tokens.css. They
 * are its own, not the site's, so restyling the site cannot redraw a certificate.
 */
export const CERTIFICATE_COLOR_TOKENS = [
  "cert-classic-bg",
  "cert-classic-ink",
  "cert-classic-dim",
  "cert-classic-accent",
  "cert-classic-faint",
  "cert-classic-grid",
] as const;

export type CertificateColorToken = (typeof CERTIFICATE_COLOR_TOKENS)[number];

/** Custom properties of a stylesheet as a name-to-value map, comments ignored. */
export function parseTokens(css: string): Record<string, string> {
  const tokens: Record<string, string> = {};
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const match of withoutComments.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
    tokens[match[1]] = match[2].trim();
  }
  return tokens;
}
