import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

// Colors and type come from design/tokens.css; no ad-hoc hex values.
// Tailwind's default palette is cleared in app/globals.css, which leaves arbitrary
// values (`bg-[#fff]`) and inline styles as the only ways around the tokens. This
// test closes those.

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SCANNED_DIRECTORIES = ["app", "components", "lib"];

const HEX_IN_CSS = /#[0-9a-fA-F]{3,8}\b/;
const HEX_IN_ARBITRARY_CLASS = /\[#[0-9a-fA-F]{3,8}\]/;
// Six or eight digits only: a quoted "#582" is the ordinal notation, not a colour.
const HEX_IN_STRING = /["'`]#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{8})["'`]/;

function filesUnder(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).flatMap((entry) => {
    const path = join(directory, entry);
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });
}

function offendingLines(path: string): string[] {
  const extension = extname(path);
  const patterns = extension === ".css"
    ? [HEX_IN_CSS]
    : extension === ".ts" || extension === ".tsx"
      ? [HEX_IN_ARBITRARY_CLASS, HEX_IN_STRING]
      : [];

  return readFileSync(path, "utf8")
    .split("\n")
    .flatMap((line, index) =>
      patterns.some((pattern) => pattern.test(line))
        ? [`${relative(ROOT, path)}:${index + 1}: ${line.trim()}`]
        : [],
    );
}

describe("design tokens", () => {
  it("are the only place a hex colour is written", () => {
    const offenders = SCANNED_DIRECTORIES.flatMap((directory) => filesUnder(join(ROOT, directory)))
      .filter((path) => !path.endsWith(".test.ts"))
      .flatMap(offendingLines);

    expect(offenders).toEqual([]);
  });
});

// The light look, and WCAG AA for text in both looks.
const TOKENS_CSS = readFileSync(join(ROOT, "design", "tokens.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/** The custom properties declared directly in the block that opens with `opening`. */
function block(opening: string): Record<string, string> {
  const start = TOKENS_CSS.indexOf(opening);
  expect(start, opening).toBeGreaterThanOrEqual(0);
  const body = TOKENS_CSS.slice(start + opening.length, TOKENS_CSS.indexOf("}", start));
  return Object.fromEntries([...body.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/g)].map((match) => [match[1], match[2].trim()]));
}

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255);
  const [r, g, b] = channels.map((value) => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (lighter + 0.05) / (darker + 0.05);
}

const TEXT_TOKENS = ["text", "text-dim", "text-faint", "accent-text", "accent-text-hi", "live", "available", "danger"];
const GROUNDS = ["bg", "surface", "surface-2"];

describe("the two looks", () => {
  const dark = block(":root {");
  const chosenLight = block(':root[data-theme="light"] {');
  const deviceLight = block(':root:not([data-theme="dark"]) {');
  const light = { ...dark, ...chosenLight };

  it("write the light palette the same where the device asks for it and where the visitor does", () => {
    expect(deviceLight).toEqual(chosenLight);
  });

  it("redefine in light every colour the site reads, and no certificate colour", () => {
    for (const name of [...TEXT_TOKENS, ...GROUNDS, "line", "line-strong", "accent", "shadow", "sheen", "cell-claimed", "pending-ring"]) {
      expect(chosenLight[name], name).toBeDefined();
    }
    expect(Object.keys(chosenLight).filter((name) => name.startsWith("cert-"))).toEqual([]);
  });

  // The icon and the link previews keep the dark look, shown where no look is chosen.
  it("leave the icon's and the link previews' colours alone, and set their words at 4.5:1", () => {
    expect(Object.keys(chosenLight).filter((name) => name.startsWith("share-"))).toEqual([]);
    for (const text of ["share-text", "share-dim", "share-faint", "share-accent"]) {
      expect(contrast(dark[text], dark["share-bg"]), text).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("set every text colour at 4.5:1 or more on every ground, in both looks", () => {
    const failures: string[] = [];
    for (const [look, palette] of [["dark", dark], ["light", light]] as const) {
      for (const text of TEXT_TOKENS) {
        for (const ground of GROUNDS) {
          const ratio = contrast(palette[text], palette[ground]);
          if (ratio < 4.5) failures.push(`${look}: --${text} on --${ground} is ${ratio.toFixed(2)}:1`);
        }
      }
    }
    expect(failures).toEqual([]);
  });
});
