"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

import { analyticsUrl } from "@/lib/analytics/redact";

// Visits, counted: Vercel Web Analytics, which sets no cookie and
// keeps no address, so claims can be read against the visits they came from. Every view
// passes through `analyticsUrl` first, which takes the keys out of the private addresses and
// leaves the owner's own pages uncounted.

function beforeSend(event: BeforeSendEvent): BeforeSendEvent | null {
  const url = analyticsUrl(event.url);
  return url === null ? null : { ...event, url };
}

export function VisitCounter() {
  return <Analytics beforeSend={beforeSend} />;
}
