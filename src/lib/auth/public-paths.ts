/** Paths reachable without a Supabase session (webhooks, ICS feed, OAuth callback). */
const PUBLIC_EXACT = new Set(["/login", "/auth/callback"]);

const PUBLIC_PREFIXES = [
  "/api/health/",
  "/api/inbox/",
  "/api/calendar/",
];

export function isPublicAppPath(pathname: string): boolean {
  if (PUBLIC_EXACT.has(pathname)) return true;
  if (PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return true;
  }
  if (
    pathname.startsWith("/api/integrations/") &&
    pathname.endsWith("/calendar/callback")
  ) {
    return true;
  }
  return false;
}