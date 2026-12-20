import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

import { database } from "@/db/client";
import { privacyRequests } from "@/db/schema";
import type { PrivacyRequest } from "@/lib/privacy/request";
import { claimsSourceKind } from "@/lib/registry/source";

// Where requests from the privacy page are kept: the database, for
// the owner to review. Where the site runs on fake claims (development and Previews), they
// are kept in memory only, so trying the form never writes to the database. A notice to the
// owner's inbox waits for an email service.

export interface PrivacyRequestStore {
  keep(request: PrivacyRequest): Promise<void>;
}

export function createDatabaseStore<T extends PgQueryResultHKT>(db: PgDatabase<T>): PrivacyRequestStore {
  return {
    async keep(request) {
      await db.insert(privacyRequests).values({
        kind: request.kind,
        entry: request.entry,
        relation: request.relation,
        details: request.details,
        replyEmail: request.reply,
      });
    },
  };
}

export function createMemoryStore(): PrivacyRequestStore & { readonly kept: readonly PrivacyRequest[] } {
  const kept: PrivacyRequest[] = [];
  return {
    kept,
    async keep(request) {
      kept.push(request);
    },
  };
}

let memory: PrivacyRequestStore | undefined;

export function privacyRequestStore(): PrivacyRequestStore {
  if (claimsSourceKind(process.env) === "fake") {
    memory ??= createMemoryStore();
    return memory;
  }
  return createDatabaseStore(database());
}
