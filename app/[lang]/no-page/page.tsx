import { notFound } from "next/navigation";

// What an address that is no page shows. The proxy routes every such address here,
// and this page is nothing but its absence: prerendered in each language, it is the site's
// own not-found page, whole and in the site's frame, served with a 404.

export default function NoPage(): never {
  notFound();
}
