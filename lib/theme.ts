// The visitor's choice of look: System,
// which follows the device, or Light or Dark. Kept in the browser only, so every page stays
// the same for everyone and can be cached; the script in the root layout applies it before
// the first paint.

export const THEME_MODES = ["system", "light", "dark"] as const;
export type ThemeMode = (typeof THEME_MODES)[number];

export const THEME_STORAGE_KEY = "minutestamp-theme";

/** A stored value read back: only Light or Dark are stored; anything else is System. */
export function parseThemeMode(stored: string | null): ThemeMode {
  return stored === "light" || stored === "dark" ? stored : "system";
}

/**
 * Runs in <head> before the page paints: marks <html> with a chosen look, so a visitor who
 * chose one never sees the other flash. System leaves it unmarked for the stylesheet's
 * `prefers-color-scheme` to decide. Storage that cannot be read means System.
 */
export const THEME_BOOT_SCRIPT = `try{var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
