"use client";

import { Share2 } from "lucide-react";
import { useSyncExternalStore } from "react";

import { useLanguage, useLocalPath } from "@/components/language";
import { ENTRY } from "@/lib/i18n/copy/entry";

// The system's own share sheet, beside Copy link. Phones have
// one; most desktop browsers do not, and there the button is not shown at all rather than
// shown and refused. The server renders nothing, so the two agree until the browser answers.

const noSubscription = () => () => {};

export function ShareButton({ path, title }: { path: string; title: string }) {
  const words = ENTRY[useLanguage()];
  const localPath = useLocalPath();
  const canShare = useSyncExternalStore(
    noSubscription,
    () => typeof navigator !== "undefined" && typeof navigator.share === "function",
    () => false,
  );
  if (!canShare) return null;

  function share() {
    navigator.share({ title, url: new URL(localPath(path), window.location.origin).href }).catch(() => {
      // Dismissed, or refused by the browser: Copy link is still there.
    });
  }

  return (
    <button type="button" className="btn-secondary" onClick={share}>
      <Share2 aria-hidden="true" size={16} strokeWidth={1.75} />
      {words.share}
    </button>
  );
}
