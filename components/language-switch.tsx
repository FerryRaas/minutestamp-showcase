"use client";

import { ArrowRight, Check, ChevronDown, Globe, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent, type MouseEvent } from "react";

import { useLanguage } from "@/components/language";
import { fill } from "@/lib/i18n/copy";
import { FRAME } from "@/lib/i18n/copy/frame";
import { LANGUAGE_TAG, SITE_LANGUAGE_DIRECTION, SITE_LANGUAGE_NAMES, SITE_LANGUAGES, type SiteLanguage } from "@/lib/i18n/languages";
import { languagesOf, pagePathOf, samePageIn, SHOWN_LANGUAGES } from "@/lib/i18n/paths";
import { SUGGESTION_STORAGE_KEY, suggestedLanguage } from "@/lib/i18n/suggestion";

// The way between the site's languages,
// as the owner approved it on 2026-09-26: a menu at the end of the
// header, the same menu on a row of its own in the footer (since 2026-10-04, opening upward), and one quiet line to a browser set to
// another of the site's languages. Each lists the languages a page is written in, so a
// language that joins is one more item. Choosing one opens the same page in it, its
// query and fragment kept; nothing ever sends a visitor by language. The owner's own pages are
// in English alone, and show none of it.

/** Where the page is now: the menu takes it when it opens, a link when it is followed. */
type Address = { readonly pathname: string; readonly search: string; readonly hash: string };

const CHANGED = "minutestamp:language-suggestion";

function addressNow(): Address {
  return { pathname: window.location.pathname, search: window.location.search, hash: window.location.hash };
}

/**
 * The only thing a choice of language does besides open the page: the suggestion is not
 * made again in this browser. Nothing else is kept, and nothing redirects.
 */
function rememberChoice() {
  try {
    localStorage.setItem(SUGGESTION_STORAGE_KEY, "closed");
  } catch {
    // Storage refused: the suggestion may come back on the next page, and no more.
  }
  window.dispatchEvent(new Event(CHANGED));
}

/** The languages the page at `pathname` is offered in; every one shown while the path is not yet known. */
function pageLanguages(pathname: string | null): readonly SiteLanguage[] {
  return pathname === null ? SITE_LANGUAGES.filter((language) => SHOWN_LANGUAGES.has(language)) : languagesOf(pagePathOf(pathname));
}

/** A link followed from a page takes the page's query and fragment with it, which only the browser knows. */
function followWithAddress(language: SiteLanguage) {
  return (event: MouseEvent<HTMLAnchorElement>) => {
    event.currentTarget.href = samePageIn(language, addressNow());
    rememberChoice();
  };
}

/** The header's switch: the current language in its own words, opening each language in its own. */
export function LanguageMenu({ pathname, placement = "down" }: { pathname: string | null; placement?: "down" | "up" }) {
  const language = useLanguage();
  const words = FRAME[language].language;
  const languages = pageLanguages(pathname);
  const menuId = useId();
  // Where the page was when the menu opened; null while it is closed.
  const [address, setAddress] = useState<Address | null>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const itemsRef = useRef<(HTMLAnchorElement | null)[]>([]);
  const focusOnOpen = useRef(0);
  const open = address !== null;

  useEffect(() => {
    if (!open) return;
    itemsRef.current.at(focusOnOpen.current)?.focus();
    function onPointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !anchorRef.current?.contains(event.target)) setAddress(null);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  if (languages.length < 2) return null;

  function openAt(item: number) {
    focusOnOpen.current = item;
    setAddress(addressNow());
  }

  function close() {
    setAddress(null);
    buttonRef.current?.focus();
  }

  function onButtonKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      openAt(event.key === "ArrowDown" ? 0 : -1);
    }
  }

  function onMenuKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    const items = itemsRef.current.filter((item) => item !== null);
    const at = items.findIndex((item) => item === document.activeElement);
    const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: items.length - 1 }[event.key];
    if (next !== undefined) {
      event.preventDefault();
      items[(next + items.length) % items.length]?.focus();
    } else if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (event.key === " ") {
      // A menu item is chosen with Space as well as Enter.
      event.preventDefault();
      items[at]?.click();
    } else if (event.key === "Tab") {
      // Tab leaves the menu as it would have left the button: on to what follows it.
      buttonRef.current?.focus();
      setAddress(null);
    }
  }

  return (
    <div ref={anchorRef} className="site-language" data-placement={placement}>
      <button
        ref={buttonRef}
        type="button"
        className="site-language__trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={fill(words.current, { name: SITE_LANGUAGE_NAMES[language] })}
        onClick={() => (open ? setAddress(null) : openAt(0))}
        onKeyDown={onButtonKeyDown}
      >
        <Globe aria-hidden="true" size={15} strokeWidth={1.75} />
        <span lang={LANGUAGE_TAG[language]} dir={SITE_LANGUAGE_DIRECTION[language]}>
          {SITE_LANGUAGE_NAMES[language]}
        </span>
        <ChevronDown aria-hidden="true" size={14} strokeWidth={1.75} className="site-language__chevron" />
      </button>
      {address !== null && (
        <ul id={menuId} className="site-language__menu" role="menu" aria-label={words.label} onKeyDown={onMenuKeyDown}>
          {languages.map((option, index) => {
            const current = option === language;
            return (
              <li key={option} role="none">
                <a
                  ref={(item) => {
                    itemsRef.current[index] = item;
                  }}
                  role="menuitemradio"
                  aria-checked={current}
                  tabIndex={-1}
                  className="site-language__option"
                  href={samePageIn(option, address)}
                  hrefLang={LANGUAGE_TAG[option]}
                  lang={LANGUAGE_TAG[option]}
                  onClick={(event) => {
                    rememberChoice();
                    // The page is already in this language: nothing to open.
                    if (current) {
                      event.preventDefault();
                      close();
                    }
                  }}
                >
                  <span dir={SITE_LANGUAGE_DIRECTION[option]}>{SITE_LANGUAGE_NAMES[option]}</span>
                  <Check aria-hidden="true" size={15} strokeWidth={1.75} className="site-language__tick" />
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/**
 * The header's switch for the page being shown. The path is only known at request time, so
 * the header renders this inside Suspense, prerendering `LanguageMenu` for every language
 * until it streams in.
 */
export function SiteLanguageMenu({ placement }: { placement?: "down" | "up" }) {
  return <LanguageMenu pathname={usePathname()} placement={placement} />;
}

function subscribeToSuggestion(onChange: () => void): () => void {
  function onStorage(event: StorageEvent) {
    if (event.key === SUGGESTION_STORAGE_KEY) onChange();
  }
  window.addEventListener(CHANGED, onChange);
  window.addEventListener("storage", onStorage);
  window.addEventListener("languagechange", onChange);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("languagechange", onChange);
  };
}

function suggestionClosed(): boolean {
  try {
    return localStorage.getItem(SUGGESTION_STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

/**
 * One quiet line to a browser set to another of the site's languages, on an English page:
 * in that language, floating at the foot of the screen so that it moves nothing as it
 * appears. Closed, or answered, it is not made again in this browser.
 */
export function LanguageSuggestion() {
  const pathname = usePathname();
  const language = useLanguage();
  const [closed, setClosed] = useState(false);
  const available = languagesOf(pagePathOf(pathname));
  // Nothing on the server, nor while hydrating: only the browser knows its languages.
  const suggested = useSyncExternalStore(
    subscribeToSuggestion,
    () => (suggestionClosed() ? null : suggestedLanguage(navigator.languages, language, available)),
    () => null,
  );
  if (suggested === null || closed) return null;

  const words = FRAME[suggested].suggestion;
  return (
    <aside className="language-suggestion" lang={LANGUAGE_TAG[suggested]} aria-label={words.label}>
      <div className="language-suggestion__line" dir={SITE_LANGUAGE_DIRECTION[suggested]}>
        <Globe aria-hidden="true" size={15} strokeWidth={1.75} />
        <span className="language-suggestion__text">{words.text}</span>
        <a
          className="language-suggestion__open"
          href={samePageIn(suggested, { pathname })}
          hrefLang={LANGUAGE_TAG[suggested]}
          onClick={followWithAddress(suggested)}
        >
          {words.open}
          <ArrowRight aria-hidden="true" size={14} strokeWidth={1.75} />
        </a>
        <button
          type="button"
          className="language-suggestion__close"
          aria-label={words.close}
          onClick={() => {
            rememberChoice();
            setClosed(true);
          }}
        >
          <X aria-hidden="true" size={15} strokeWidth={1.75} />
        </button>
      </div>
    </aside>
  );
}
