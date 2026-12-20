import { notFound } from "next/navigation";

// A safety net: an address the proxy lets through but no route here answers. The
// proxy sends every address it knows to be no page to `no-page` instead, which is
// prerendered; this renders the same words, in the site's frame and the visitor's language.

/** Nothing here is ever shown, so there is no navigation into it to check for an instant UI. */
export const instant = false;

export default function Missing(): never {
  notFound();
}
