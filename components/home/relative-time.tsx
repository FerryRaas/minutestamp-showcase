"use client";

import { useLanguage } from "@/components/language";
import { useEpochMinute } from "@/components/use-clock";
import { stampedOn, timeAgo } from "@/lib/home/recent";

/** `9 minutes ago`, from the stamp in full until the page knows the time. */
export function RelativeTime({ iso }: { iso: string }) {
  const epoch = useEpochMinute();
  const language = useLanguage();
  return (
    <time dateTime={iso} title={stampedOn(iso, language)}>
      {/* Words, not figures: the site sets every time element in the monospace face. */}
      <span className="relative-time">{epoch === null ? stampedOn(iso, language) : timeAgo(iso, epoch * 60_000, language)}</span>
    </time>
  );
}
