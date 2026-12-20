type SiteEnv = Readonly<Record<string, string | undefined>>;

/**
 * The public origin, for canonical URLs and link previews. SITE_URL wins wherever it is
 * set. Without it, a Vercel Preview uses its branch URL, so a shared preview link
 * describes itself, and development falls back to the local server.
 */
export function siteUrl(env: SiteEnv = process.env): URL {
  if (env.SITE_URL) return new URL(env.SITE_URL);

  const vercelHost =
    env.VERCEL_ENV === "preview"
      ? (env.VERCEL_BRANCH_URL ?? env.VERCEL_URL)
      : env.VERCEL_ENV === "production"
        ? env.VERCEL_PROJECT_PRODUCTION_URL
        : undefined;
  if (vercelHost) return new URL(`https://${vercelHost}`);

  return new URL("http://localhost:3000");
}

/**
 * The live site has one address (2026-10-09, the owner's word). Vercel also serves the
 * production deployment at `minutestamp.vercel.app` and at each deployment's own URL; a page
 * asked for at any of them goes to SITE_URL instead, so one address is ever shared, and
 * the checkout, which Paddle opens only on the approved domain, is never reached elsewhere.
 * Null where nothing should move: a preview, development, or production without SITE_URL.
 */
export function otherHostRedirect(host: string | null, env: SiteEnv = process.env): URL | null {
  if (env.VERCEL_ENV !== "production" || !env.SITE_URL || host === null) return null;
  const site = new URL(env.SITE_URL);
  const asked = host.toLowerCase().replace(/:\d+$/, "");
  return asked === site.hostname ? null : new URL("/", site);
}

/**
 * Whether the registry is open to the public. Until it is, the
 * site answers normally but asks every crawler to stay away: a domain of one's own carries
 * no `noindex` header the way a preview URL does, so nothing else would keep an unopened
 * registry out of search results.
 *
 * Set `REGISTRY_OPEN=on` at launch, deliberately, as the last switch thrown.
 */
export function registryIsOpen(env: SiteEnv = process.env): boolean {
  return env.REGISTRY_OPEN === "on";
}
