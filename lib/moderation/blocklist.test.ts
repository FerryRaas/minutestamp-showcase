import { describe, expect, it } from "vitest";

import { blockedReason, defaultBlocklistConfig, normalizeForMatching } from "@/lib/moderation/blocklist";

// The blocklist that catches the obvious before a
// person has to read it, and before a charge is taken for something that will be refused.
// It is deliberately narrow: everything it does not catch still waits for a reader
// (invariant 9), so a miss costs a moment of someone's time, while a false positive turns
// an innocent name away. Names win ties.

describe("what a name may not be", () => {
  it("lets ordinary names through, including ones that merely contain awkward letters", () => {
    for (const name of [
      "M. Okafor",
      "Scunthorpe",           // the classic false positive; the list matches words, not fragments
      "Cockburn",
      "Assunta Grassi",
      "Zoë Brontë",
      "عائلة الحداد",
      "سارة وعمر",
      "Ana & João, 1998",
    ]) {
      expect(blockedReason(name), name).toBeNull();
    }
  });

  it("lets through the real names the list could have caught", () => {
    for (const name of [
      "Tim Oronsay",          // reads as "moron" only if the gap between words is closed
      "Hishikawa Moronobu",   // carries "moron", and is named in the allowed list
      "J.R.R. Tolkien",       // initials spelled apart, which spell nothing
      "Twitchell",            // "twit" is four letters, read as a whole word only
      "Homo sapiens, 1758",
      "Analysis & Co.",
      "عبد الكريم",
    ]) {
      expect(blockedReason(name), name).toBeNull();
    }
  });

  it("turns away a refused term, however it is spelled", () => {
    const term = defaultBlocklistConfig.refused[0];
    for (const written of [term, term.toUpperCase(), `Mr ${term}`, term.split("").join("."), term.replace(/a/g, "@").replace(/o/g, "0")]) {
      expect(blockedReason(written), written).toBe("refused");
    }
  });

  it("turns away an address or a handle, which is what spam looks like here", () => {
    for (const text of ["www.example.com", "visit example.com now", "http://example.com", "buy@example.com", "@my_handle"]) {
      expect(blockedReason(text), text).toBe("spam");
    }
  });

  it("keeps the registry's own voice for itself", () => {
    for (const text of ["MinuteStamp", "minutestamp support", "The Registry Admin", "Administrator"]) {
      expect(blockedReason(text), text).toBe("reserved");
    }
  });

  it("reads Arabic the same way, past its marks and its stretching", () => {
    const [arabic] = defaultBlocklistConfig.refused.filter((term) => /\p{Script=Arabic}/u.test(term));
    expect(blockedReason(arabic)).toBe("refused");
    expect(blockedReason(arabic.split("").join("ـ"))).toBe("refused");
  });

  it("strips what hides a word: case, marks, stretching and the usual letter swaps", () => {
    expect(normalizeForMatching("Zoë")).toBe("zoe");
    // Punctuation becomes space, so letters spelled apart stay apart here; joining a run
    // of single letters, in the matching, is what reads them as one word again.
    expect(normalizeForMatching("S.C.A.M")).toBe("s c a m");
    expect(normalizeForMatching("h@ck0r")).toBe("hackor");
    expect(normalizeForMatching("مـــرحبا")).toBe("مرحبا");
  });

  it("reads a term inside a word once it is long enough, and only then", () => {
    expect(blockedReason("scoundrels")).toBe("refused");   // nine letters, read inside
    expect(blockedReason("Twitchell")).toBeNull();         // `twit`, four, whole words only
    expect(blockedReason("a twit here")).toBe("refused");
  });

  it("reads letters spelled apart as one word, and never across two real words", () => {
    expect(blockedReason("m o r o n")).toBe("refused");
    expect(blockedReason("t.w.i.t.")).toBe("refused");
    expect(blockedReason("Tim Oronsay")).toBeNull();
  });

  it("carries a list with no empty or duplicated term", () => {
    const { refused } = defaultBlocklistConfig;
    expect(new Set(refused).size).toBe(refused.length);
    expect(refused.every((term) => term.trim() === term && term.length > 0)).toBe(true);
  });

  it("follows the config, so a term added there is turned away without touching the code", () => {
    const config = { ...defaultBlocklistConfig, refused: ["nadirword"], reserved: [], allowed: [] };
    expect(blockedReason("A nadirword here", config)).toBe("refused");
    expect(blockedReason("MinuteStamp", config)).toBeNull();
  });
});
