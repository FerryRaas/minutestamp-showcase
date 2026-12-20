// Development surfaces: the fake claims of M1 and the certificate tools of M2b. Allowed in
// development, in tests, and on a Vercel Preview, where link previews and deployed assets
// are checked. A production deployment refuses them all, whatever else is switched on.
//
// And so does any deployment that has a public home. minutestamp.com was attached to
// a branch, which Vercel files under `preview`, so `/dev/certificates` answered on the real
// domain. What a deployment is for is said by the address it answers at, not by the
// environment a host happens to file it under — so `SITE_URL` closes them too.

export type DevEnv = {
  readonly NODE_ENV?: string;
  readonly VERCEL_ENV?: string;
  /** The public origin, where one is set. A deployment with one is somebody's destination. */
  readonly SITE_URL?: string;
};

const LOCAL = new Set(["localhost", "127.0.0.1", "[::1]", "0.0.0.0"]);

/** Whether this deployment answers at an address the public could arrive at. */
function hasPublicHome(siteUrl: string | undefined): boolean {
  if (!siteUrl) return false;
  try {
    return !LOCAL.has(new URL(siteUrl).hostname);
  } catch {
    // An address we cannot read is not one to take chances on.
    return true;
  }
}

export function devSurfacesAllowed(env: DevEnv): boolean {
  if (env.VERCEL_ENV === "production") return false;
  if (hasPublicHome(env.SITE_URL)) return false;
  return env.NODE_ENV === "development" || env.NODE_ENV === "test" || env.VERCEL_ENV === "preview";
}
