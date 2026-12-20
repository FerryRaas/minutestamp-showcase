"use client";

import { ServerError } from "@/components/server-error";

// A page that failed, inside the site's header and footer, in place of the framework's.
export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return <ServerError digest={error.digest} retry={retry} />;
}
