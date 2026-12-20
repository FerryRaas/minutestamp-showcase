import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { parseTokens } from "@/lib/certificate/tokens";

// The colours every drawing reads: the design tokens, and the generated flag colours a
// national day's band stripes with. Read once per process.

let tokens: Promise<Record<string, string>> | undefined;

export function loadCertificateTokens(): Promise<Record<string, string>> {
  tokens ??= Promise.all(
    ["tokens.css", "flag-colours.css"].map((file) => readFile(join(process.cwd(), "design", file), "utf8").then(parseTokens)),
  ).then(([design, flags]) => ({ ...design, ...flags }));
  return tokens;
}
