// Live GitHub star counts for Free Repos cards — client-side only.
// The catalog stores a real fallback count per repo (fetched 7 Dec 2026
// from GitHub's own badge service; exact for the four the API returned).
// The live fetch uses the public GitHub API with NO key (60 requests per
// hour per visitor IP). A 1-hour in-memory + sessionStorage cache means a
// page of 20 repos costs ~20 requests once, not on every visit — and when
// the API is unreachable or rate-limited, the stored count shows instead
// of a blank or a fake number. Never invent a count: fallback first.

const mem = new Map<string, { stars: number; at: number }>();
const TTL = 3600_000; // 1 hour
const LS_KEY = "nexlume:repoStars";

type CacheEntry = { stars: number; at: number };

function readStore(): Record<string, CacheEntry> {
  try {
    const raw = sessionStorage.getItem(LS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, CacheEntry>) : {};
  } catch { return {}; }
}
function writeStore(store: Record<string, CacheEntry>) {
  try { sessionStorage.setItem(LS_KEY, JSON.stringify(store)); } catch { /* full/blocked */ }
}

export async function getRepoStars(repo: string, fallback: number): Promise<number> {
  const now = Date.now();
  const cached = mem.get(repo);
  if (cached && now - cached.at < TTL) return cached.stars;
  const stored = readStore()[repo];
  if (stored && now - stored.at < TTL) {
    mem.set(repo, stored);
    return stored.stars;
  }
  try {
    const r = await fetch(`https://api.github.com/repos/${repo}`);
    if (!r.ok) throw new Error(`github ${r.status}`);
    const j = await r.json() as { stargazers_count?: unknown };
    const stars = typeof j.stargazers_count === "number" ? j.stargazers_count : fallback;
    const entry = { stars, at: now };
    mem.set(repo, entry);
    const store = readStore();
    store[repo] = entry;
    writeStore(store);
    return stars;
  } catch {
    return fallback;
  }
}

/** Compact star count: 460020 -> "460k", 1250 -> "1.3k", 980 -> "980". */
export function formatStars(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "k";
  return String(n);
}
