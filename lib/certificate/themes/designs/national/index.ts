import { AFRICA_SYMBOLS } from "@/lib/certificate/themes/designs/national/africa";
import { AMERICAS_REST_SYMBOLS } from "@/lib/certificate/themes/designs/national/americas-rest";
import { AMERICAS_SYMBOLS } from "@/lib/certificate/themes/designs/national/americas";
import { ARAB_STATE_SYMBOLS } from "@/lib/certificate/themes/designs/national/arab-states";
import { ASIA_REST_SYMBOLS } from "@/lib/certificate/themes/designs/national/asia-rest";
import { ASIA_OCEANIA_AFRICA_SYMBOLS } from "@/lib/certificate/themes/designs/national/asia-oceania-africa";
import { EUROPE_SYMBOLS } from "@/lib/certificate/themes/designs/national/europe";
import { EUROPE_REST_SYMBOLS } from "@/lib/certificate/themes/designs/national/europe-rest";
import { OCEANIA_SYMBOLS } from "@/lib/certificate/themes/designs/national/oceania";
import type { NationalSymbol } from "@/lib/certificate/themes/designs/national/kit";

// Every country's symbol, by the code design/flag-colours.css names it by, batch by
// batch as the owner approves them. A country with none keeps the national day template.

export const NATIONAL_SYMBOLS: Readonly<Record<string, NationalSymbol>> = {
  ...ARAB_STATE_SYMBOLS,
  ...AMERICAS_SYMBOLS,
  ...EUROPE_SYMBOLS,
  ...ASIA_OCEANIA_AFRICA_SYMBOLS,
  ...EUROPE_REST_SYMBOLS,
  ...AFRICA_SYMBOLS,
  ...ASIA_REST_SYMBOLS,
  ...AMERICAS_REST_SYMBOLS,
  ...OCEANIA_SYMBOLS,
};

/**
 * The symbol a national day's theme draws: its country is the first one or two parts of the
 * occasion's id that have a symbol, which tells `national-gb-eng-…` from `national-gb-…`.
 */
export function nationalSymbolFor(theme: string, prefix: string): NationalSymbol | null {
  const parts = theme.slice(prefix.length).split("-");
  for (const size of [2, 1]) {
    const symbol = NATIONAL_SYMBOLS[parts.slice(0, size).join("-")];
    if (symbol !== undefined) return symbol;
  }
  return null;
}
