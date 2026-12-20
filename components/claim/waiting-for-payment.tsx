"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useLanguage } from "@/components/language";
import { CLAIM } from "@/lib/i18n/copy/claim";

// A payment lands on the webhook, not on the browser's return (invariant 5), so a buyer can
// arrive here a moment before the claim is an entry. This waits for it, quietly.

const EVERY_MS = 2000;
const GIVE_UP_AFTER = 30;

export function WaitingForPayment() {
  const router = useRouter();
  const words = CLAIM[useLanguage()].done;
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (tries >= GIVE_UP_AFTER) return;
    const timer = window.setTimeout(() => {
      setTries((count) => count + 1);
      router.refresh();
    }, EVERY_MS);
    return () => window.clearTimeout(timer);
  }, [tries, router]);

  return (
    <p className="done__waiting" role="status">
      <Loader2 aria-hidden="true" size={16} strokeWidth={1.75} className="claim__spin" />
      {tries < GIVE_UP_AFTER ? words.waiting : words.gaveUp}
    </p>
  );
}
