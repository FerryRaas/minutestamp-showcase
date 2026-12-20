import { describe, expect, it } from "vitest";

import { parseThemeMode, THEME_BOOT_SCRIPT, THEME_STORAGE_KEY } from "@/lib/theme";

// The visitor's look, kept in their browser and applied before the first paint.
describe("the visitor's choice of look", () => {
  it("reads back Light or Dark, and anything else as System", () => {
    expect(parseThemeMode("light")).toBe("light");
    expect(parseThemeMode("dark")).toBe("dark");
    expect(parseThemeMode(null)).toBe("system");
    expect(parseThemeMode("system")).toBe("system");
    expect(parseThemeMode("sepia")).toBe("system");
  });

  it("is applied by the boot script only when chosen, and survives storage that throws", () => {
    function boot(stored: string | null, throws = false): string | undefined {
      const dataset: Record<string, string> = {};
      const localStorage = {
        getItem(key: string) {
          if (throws) throw new Error("blocked");
          return key === THEME_STORAGE_KEY ? stored : null;
        },
      };
      const run = new Function("localStorage", "document", THEME_BOOT_SCRIPT);
      run(localStorage, { documentElement: { dataset } });
      return dataset.theme;
    }
    expect(boot("light")).toBe("light");
    expect(boot("dark")).toBe("dark");
    expect(boot(null)).toBeUndefined();
    expect(boot("<script>")).toBeUndefined();
    expect(boot("light", true)).toBeUndefined();
  });
});
