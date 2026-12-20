import { cacheLife } from "next/cache";

import { occasionCoinPath } from "@/lib/certificate/emblem";
import { loadCertificateTokens } from "@/lib/certificate/palette";

// What the occasion pages mark each occasion with, read once: a coin changes only
// with its design, and a flag's colours only when design/flag-colours.css is regenerated.

export async function coinPaths(ids: readonly string[]): Promise<Readonly<Record<string, string | null>>> {
  "use cache";
  cacheLife("max");
  const paths = await Promise.all(ids.map((id) => occasionCoinPath(id)));
  return Object.fromEntries(ids.map((id, index) => [id, paths[index]]));
}

/**
 * Each country's flag colours, most of the flag first, from the generated
 * design/flag-colours.css: two or three. Every national day's coin is the same emblem, so a
 * country is told apart by these instead, shown as dots and never as a flag.
 */
export async function flagColours(countries: readonly string[]): Promise<Readonly<Record<string, readonly string[]>>> {
  "use cache";
  cacheLife("max");
  const tokens = await loadCertificateTokens();
  return Object.fromEntries(
    countries.map((country) => {
      const code = country.toLowerCase();
      return [country, [1, 2, 3].flatMap((index) => tokens[`flag-${code}-${index}`] ?? [])];
    }),
  );
}
