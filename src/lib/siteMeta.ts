// Client-safe site helpers. Pure functions only — this file must NEVER import
// the catalog (which contains the Adults Only section). Server code may
// re-export these from lib/catalog.ts.

/** Deterministic 2-letter initials from the site name — the same site gets
 *  the same initials on every surface. */
export function siteInitials(name: string): string {
  const words = name.replace(/[^A-Za-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  const clean = name.replace(/[^A-Za-z0-9]/g, "");
  return clean.slice(0, 2).toUpperCase() || "??";
}

/** Favicon sources for a site, best first. Google's service has the real
 *  logo for 146/147 catalog sites, but a single source means one failure —
 *  a 404, a blocked host, a throttled or flaky mobile connection — shows
 *  initials forever, which is what AJ saw on his phone: the novels all
 *  return 200 on Google from a desktop network, yet one hiccup on mobile
 *  left them as letters with no retry. The chain falls through until one
 *  loads: Google by full host, Google by apex domain (fixes subdomain
 *  homes like store.epicgames.com, the one Google 404s), DuckDuckGo's
 *  icon service (a different service, so it still works if Google is
 *  blocked or throttled), then the site's own /favicon.ico. Verified
 *  against the live services: the chain covers all 147 catalog sites. */
export function faviconSources(home: string): string[] {
  let host = "";
  let origin = "";
  try {
    const u = new URL(home);
    host = u.hostname;
    origin = u.origin;
  } catch {
    return [];
  }
  const parts = host.split(".");
  const apex = parts.length > 2 ? parts.slice(-2).join(".") : host;
  const sources = [
    `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`,
  ];
  if (apex !== host) sources.push(`https://www.google.com/s2/favicons?domain=${encodeURIComponent(apex)}&sz=128`);
  sources.push(`https://icons.duckduckgo.com/ip3/${encodeURIComponent(host)}.ico`);
  if (origin) sources.push(`${origin}/favicon.ico`);
  return sources;
}

/** Real favicon for a site — the first (best) source. Kept for callers
 *  that only need one URL; the SiteLogo component uses faviconSources
 *  so it can fall through the whole chain. */
export function faviconUrl(home: string): string | null {
  return faviconSources(home)[0] ?? null;
}
