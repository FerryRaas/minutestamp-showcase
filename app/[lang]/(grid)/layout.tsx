import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";

import { DateNavigator, NavigatorSkeleton } from "@/components/day/date-navigator";
import { registryToday } from "@/lib/clock";
import { DAY } from "@/lib/i18n/copy/day";
import { siteLanguage } from "@/lib/i18n/server";

// Shared by the day pages, `/day/[date]` (`/` until M2c.4, which gave it the home page). The layout persists across client navigation, so the
// date navigator stays put while only the day below it changes.
export default async function GridLayout({ children }: { children: ReactNode }) {
  const language = await siteLanguage();
  return (
    <main className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6">
      <p className="text-sm text-fg-dim">{DAY[language].statement}</p>
      <Suspense fallback={<NavigatorSkeleton />}>
        <Navigator />
      </Suspense>
      {children}
    </main>
  );
}

async function Navigator() {
  await connection();
  return <DateNavigator today={registryToday()} />;
}
