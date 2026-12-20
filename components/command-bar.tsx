"use client";

import { CalendarDays, Clock, Flag, Search, Sparkles, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";

import { useLanguage, useLocalPath } from "@/components/language";
import { commandsFor, type Command } from "@/lib/day/command";
import { localMinute, registryToday } from "@/lib/clock";
import { selectedDateFromPath } from "@/lib/day/navigation";
import { FRAME } from "@/lib/i18n/copy/frame";
import { pagePathOf } from "@/lib/i18n/paths";
import { claimableRange } from "@/lib/pricing/price";
import { minuteIndexToClock } from "@/lib/pricing/minute";

// The command bar: ⌘K or Ctrl+K anywhere, or the
// header's trigger, opens it. It finds a minute, a day or an occasion, and replaced the grid's
// search box and the navigator's date field. What a query means is lib/day/command.ts. The
// grid card's own trigger became a date picker, since the two opened the same bar a
// few centimetres apart; so the header's shows on a phone too now, as its icon.

/** Asks the grid on show to open a minute's popover; its detail is the minute index. */
export const FOCUS_MINUTE = "minutestamp:focus-minute";

const noSubscription = () => () => {};
function useIsMac() {
  return useSyncExternalStore(noSubscription, () => /Mac|iPhone|iPad/.test(navigator.platform), () => false);
}

/** The shortcut as this visitor's keyboard writes it. */
export function Shortcut() {
  return <kbd>{useIsMac() ? "⌘K" : "Ctrl K"}</kbd>;
}

export function CommandBar() {
  const [open, setOpen] = useState(false);
  const words = FRAME[useLanguage()].command;

  useEffect(() => {
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((current) => !current);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      {/* Named for a phone too, where only its icon shows. */}
      <button type="button" className="command-trigger" aria-label={words.trigger} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <Search aria-hidden="true" size={15} strokeWidth={1.75} />
        <span>{words.trigger}</span>
        <Shortcut />
      </button>
      {/* Into the body: the header blurs what passes beneath it, which would hold a fixed layer inside it. */}
      {open && createPortal(<CommandDialog onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

const ICONS: Record<Command["kind"], LucideIcon> = { minute: Clock, day: CalendarDays, occasion: Sparkles };

function CommandDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const language = useLanguage();
  const localPath = useLocalPath();
  const words = FRAME[language].command;
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);

  // The dialog only ever renders in the browser, once opened, so it reads the page it is on.
  const context = useMemo(() => {
    // Today on the visitor's clock: what they mean by Today and by `31`.
    const today = localMinute(new Date()).date;
    // What is open is the registry's to say, from its own today.
    const registry = registryToday();
    const onGrid = selectedDateFromPath(pagePathOf(window.location.pathname), registry);
    return { today, shownDate: onGrid ?? today, onGrid: onGrid !== null, range: claimableRange(registry), language };
  }, [language]);
  const commands = commandsFor(query, context);
  const current = Math.min(selected, Math.max(0, commands.length - 1));

  // Focus the field on opening; give focus back to wherever it was on closing.
  useEffect(() => {
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    inputRef.current?.focus();
    return () => before?.focus();
  }, []);

  useEffect(() => {
    document.getElementById(`${listId}-${current}`)?.scrollIntoView({ block: "nearest" });
  }, [listId, current]);

  function run(command: Command) {
    onClose();
    if (command.kind === "minute") {
      if (context.onGrid && command.date === context.shownDate) {
        window.dispatchEvent(new CustomEvent(FOCUS_MINUTE, { detail: command.minuteIndex }));
      } else {
        router.push(localPath(`/day/${command.date}#${minuteIndexToClock(command.minuteIndex)}`), { scroll: !context.onGrid });
      }
      return;
    }
    router.push(localPath(`/day/${command.date}`), { scroll: !context.onGrid });
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setSelected(Math.min(Math.max(0, current + step), Math.max(0, commands.length - 1)));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const command = commands[current];
      if (command !== undefined) run(command);
    } else if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    }
  }

  return (
    <div className="command-backdrop" onPointerDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="command" role="dialog" aria-modal="true" aria-label={words.dialog}>
        <div className="command__field">
          <Search aria-hidden="true" size={17} strokeWidth={1.75} />
          <input
            ref={inputRef}
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={commands.length > 0 ? `${listId}-${current}` : undefined}
            aria-label={words.dialog}
            placeholder={words.placeholder}
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSelected(0);
            }}
            onKeyDown={onKeyDown}
          />
          <kbd>esc</kbd>
        </div>

        <ul id={listId} role="listbox" className="command__list" aria-label={words.results}>
          {commands.length === 0 ? (
            <li className="command__empty">{words.empty}</li>
          ) : (
            commands.map((command, index) => {
              const Icon = command.kind === "occasion" && command.occasionId.startsWith("national-") ? Flag : ICONS[command.kind];
              return (
                <li
                  key={`${command.kind}-${command.date}-${command.label}`}
                  id={`${listId}-${index}`}
                  role="option"
                  aria-selected={index === current}
                  className="command__item"
                  onPointerMove={() => index !== current && setSelected(index)}
                  onClick={() => run(command)}
                >
                  <Icon aria-hidden="true" size={16} strokeWidth={1.75} />
                  <span className={command.kind === "minute" ? "command__label tabular" : "command__label"}>{command.label}</span>
                  <span className="command__detail">{command.detail}</span>
                </li>
              );
            })
          )}
        </ul>

        <div className="command__foot" aria-hidden="true">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> {words.move}
          </span>
          <span>
            <kbd>↵</kbd> {words.open}
          </span>
        </div>
      </div>
    </div>
  );
}
