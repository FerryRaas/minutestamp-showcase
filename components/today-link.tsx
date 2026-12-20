"use client";

import Link from "next/link";
import type { ComponentProps } from "react";

import { useLocalPath } from "@/components/language";
import { useLocalToday } from "@/components/use-clock";

/**
 * A link to today's grid on the visitor's clock, in the page's language.
 * Before the page knows the time it points at `/day`, which the proxy sends to the
 * visitor's today as best it can tell.
 */
export function TodayLink(props: Omit<ComponentProps<typeof Link>, "href">) {
  const today = useLocalToday();
  const localPath = useLocalPath();
  return <Link {...props} href={localPath(today === null ? "/day" : `/day/${today}`)} />;
}
