import { waitUntil } from "@vercel/functions";

import type { ClaimsSource } from "@/lib/registry/source";

// Vercel freezes a server between requests. A connection it was still opening is dead when it
// thaws, and the read waiting on it fails though the database is well. Such a read is asked
// once more, and the server is asked to stay awake until a read it has begun is over, even if
// the visitor has gone (off Vercel, that does nothing). Reads only: a write that lost its connection may have been done already.

/** Whether a failure, or what caused it, is a connection that dropped or never opened. */
export function isDroppedConnection(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const code = "code" in error ? error.code : undefined;
  return (
    code === "ECONNRESET" ||
    error.message.startsWith("Connection terminated") ||
    error.message === "Authentication timed out" ||
    isDroppedConnection(error.cause)
  );
}

async function onceMore<T>(read: () => Promise<T>): Promise<T> {
  const answer = read().catch((error: unknown) => {
    if (!isDroppedConnection(error)) throw error;
    return read();
  });
  waitUntil(answer.catch(() => undefined));
  return answer;
}

/** The same source, each read asked a second time if its connection dropped. */
export function retryingReads(source: ClaimsSource): ClaimsSource {
  return {
    entryByRegistryNumber: (registryNumber) => onceMore(() => source.entryByRegistryNumber(registryNumber)),
    heldMinutes: (date) => onceMore(() => source.heldMinutes(date)),
    claimedCount: (date) => onceMore(() => source.claimedCount(date)),
    claimedCounts: (from, to) => onceMore(() => source.claimedCounts(from, to)),
    heldClaim: (date, minuteIndex) => onceMore(() => source.heldClaim(date, minuteIndex)),
    heldAmong: (minutes) => onceMore(() => source.heldAmong(minutes)),
    recentEntries: (limit) => onceMore(() => source.recentEntries(limit)),
  };
}
