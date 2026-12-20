import { loadCertificateTokens } from "@/lib/certificate/palette";

// The colours of the pictures the site sends out: its icon and its
// link previews, from the --share-* tokens in design/tokens.css. They are the dark look's,
// kept apart so the light look, which redefines the site's own tokens, never reaches them.

const SHARE_COLOR_TOKENS = {
  bg: "share-bg",
  cell: "share-cell",
  markTop: "share-mark-top",
  markBottom: "share-mark-bottom",
  markEdge: "share-mark-edge",
  text: "share-text",
  dim: "share-dim",
  faint: "share-faint",
  accent: "share-accent",
} as const;

export type SharePalette = { readonly [Role in keyof typeof SHARE_COLOR_TOKENS]: string };

export function sharePaletteFrom(tokens: Readonly<Record<string, string>>): SharePalette {
  const entries = Object.entries(SHARE_COLOR_TOKENS).map(([role, token]) => {
    const value = tokens[token];
    if (value === undefined) throw new Error(`design/tokens.css has no --${token}`);
    return [role, value];
  });
  return Object.fromEntries(entries) as SharePalette;
}

export async function loadSharePalette(): Promise<SharePalette> {
  return sharePaletteFrom(await loadCertificateTokens());
}
