"use client";

import { Check, Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";

import { useLanguage } from "@/components/language";
import { fill } from "@/lib/i18n/copy";
import { FRAME } from "@/lib/i18n/copy/frame";
import { parseThemeMode, THEME_MODES, THEME_STORAGE_KEY, type ThemeMode } from "@/lib/theme";

// The theme switch: in the header from
// tablet width as a menu behind the current look's icon, and in the footer of every page
// as three icons. Both read and write one choice, kept in this browser.

const CHANGED = "minutestamp:theme";

const ICONS: Record<ThemeMode, LucideIcon> = { system: Monitor, light: Sun, dark: Moon };

function readMode(): ThemeMode {
  try {
    return parseThemeMode(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return "system";
  }
}

function subscribe(onChange: () => void): () => void {
  // Another tab choosing a look changes this one too.
  function onStorage(event: StorageEvent) {
    if (event.key !== THEME_STORAGE_KEY) return;
    markRoot(readMode());
    onChange();
  }
  window.addEventListener(CHANGED, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function markRoot(mode: ThemeMode) {
  const root = document.documentElement;
  if (mode === "system") delete root.dataset.theme;
  else root.dataset.theme = mode;
}

function chooseMode(mode: ThemeMode) {
  try {
    if (mode === "system") localStorage.removeItem(THEME_STORAGE_KEY);
    else localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // Storage refused: the look still changes for this page.
  }
  markRoot(mode);
  window.dispatchEvent(new Event(CHANGED));
}

/** The chosen look; System on the server and while hydrating, which is also the default. */
function useThemeMode(): ThemeMode {
  return useSyncExternalStore(subscribe, readMode, () => "system");
}

/** The header's switch: the current look's icon, opening the three choices. */
export function ThemeMenu() {
  const mode = useThemeMode();
  const words = FRAME[useLanguage()].theme;
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const anchorRef = useRef<HTMLDivElement>(null);
  const Icon = ICONS[mode];

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !anchorRef.current?.contains(event.target)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={anchorRef} className="theme-menu">
      <button
        type="button"
        className="icon-button theme-menu__trigger"
        aria-label={fill(words.current, { mode: words[mode] })}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((current) => !current)}
      >
        <Icon aria-hidden="true" size={16} strokeWidth={1.75} />
      </button>
      {open && (
        <div id={menuId} className="theme-menu__panel" role="group" aria-label={words.label}>
          {THEME_MODES.map((option) => {
            const OptionIcon = ICONS[option];
            return (
              <button
                key={option}
                type="button"
                className="theme-menu__option"
                aria-pressed={option === mode}
                onClick={() => {
                  chooseMode(option);
                  setOpen(false);
                }}
              >
                <OptionIcon aria-hidden="true" size={16} strokeWidth={1.75} />
                {words[option]}
                <Check aria-hidden="true" size={15} strokeWidth={1.75} className="theme-menu__tick" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** The footer's switch: the three looks as icons, on every page and at every width. */
export function ThemeChoice() {
  const mode = useThemeMode();
  const words = FRAME[useLanguage()].theme;
  return (
    <div className="theme-choice" role="group" aria-label={words.label}>
      {THEME_MODES.map((option) => {
        const OptionIcon = ICONS[option];
        const label = words[option];
        return (
          <button
            key={option}
            type="button"
            className="theme-choice__option"
            aria-pressed={option === mode}
            aria-label={label}
            title={label}
            onClick={() => chooseMode(option)}
          >
            <OptionIcon aria-hidden="true" size={15} strokeWidth={1.75} />
          </button>
        );
      })}
    </div>
  );
}
