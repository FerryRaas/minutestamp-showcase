"use client";

import { Check, CircleAlert, Link2 } from "lucide-react";
import { useEffect, useState } from "react";

import { useLanguage, useLocalPath } from "@/components/language";
import { ENTRY } from "@/lib/i18n/copy/entry";

// Copies the minute's own page, as the grid popover's button does, and says so
// in place for a moment. The page copied is in the
// language of the page it is on, once that page is written in it.

const SHOWN_MS = 1800;

export function CopyLink({ path }: { path: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const words = ENTRY[useLanguage()];
  const localPath = useLocalPath();

  useEffect(() => {
    if (state === "idle") return;
    const timer = window.setTimeout(() => setState("idle"), SHOWN_MS);
    return () => window.clearTimeout(timer);
  }, [state]);

  function copy() {
    navigator.clipboard
      .writeText(new URL(localPath(path), window.location.origin).href)
      .then(() => setState("copied"))
      .catch(() => setState("failed"));
  }

  const Icon = state === "copied" ? Check : state === "failed" ? CircleAlert : Link2;
  return (
    <button type="button" className="btn-secondary" data-state={state} onClick={copy}>
      <Icon aria-hidden="true" size={16} strokeWidth={1.75} />
      <span aria-live="polite">{state === "copied" ? words.copied : state === "failed" ? words.copyFailed : words.copy}</span>
    </button>
  );
}
