import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { CERTIFICATE_COLOR_TOKENS, parseTokens } from "@/lib/certificate/tokens";

// The certificate cannot use CSS variables, so it reads the values out of
// design/tokens.css rather than repeating them (no ad-hoc hex values).
describe("reading design tokens", () => {
  it("picks custom properties out of a stylesheet", () => {
    const css = ":root {\n  --bg:  #080B12;\n  --fs-xs: 0.75rem; --s-1: 4px;\n  /* --commented: #000; */\n}";
    expect(parseTokens(css)).toEqual({ bg: "#080B12", "fs-xs": "0.75rem", "s-1": "4px" });
  });

  it("finds every colour the certificate needs in design/tokens.css, as a hex value", () => {
    const tokens = parseTokens(readFileSync(join(process.cwd(), "design/tokens.css"), "utf8"));
    for (const name of CERTIFICATE_COLOR_TOKENS) {
      expect(tokens[name], name).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });
});
