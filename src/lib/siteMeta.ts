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

/** Real favicon for a site, from Google's favicon service (verified live:
 *  returns the site's real logo at 128px, 404 for unknown hosts). */
export function faviconUrl(home: string): string | null {
  try {
    const host = new URL(home).hostname;
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`;
  } catch {
    return null;
  }
}
