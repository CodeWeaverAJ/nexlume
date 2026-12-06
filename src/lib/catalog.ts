// Server-only catalog access. NEVER import this file from a client component:
// it contains the full catalog including the Adults Only section. Client code
// must go through /api/catalog, which filters adult entries server-side.
import { sections, allSites, siteBySlug, siteByName, sectionById, codingSites, catalog } from "../data/catalog";
import type { Site, Section } from "../data/catalog";

export type { Site, Section };
export { sections, allSites, siteBySlug, siteByName, sectionById, codingSites };
export const totalSites = catalog.totalSites;

export const ADULT_SECTION_ID = "adult";

export const adultSites: Site[] = sectionById.get("adult")?.sites ?? [];
export const adultNames: string[] = adultSites.map((s) => s.name);
export const adultHosts: string[] = adultSites.map((s) => {
  try { return new URL(s.home).hostname.replace(/^www\./, ""); } catch { return ""; }
}).filter(Boolean);

/** Public sections (adult excluded unless unlocked). */
export function publicSections(adultUnlocked: boolean): Section[] {
  return adultUnlocked ? sections : sections.filter((s) => s.id !== ADULT_SECTION_ID);
}

export function visibleSites(adultUnlocked: boolean): Site[] {
  return adultUnlocked ? allSites : allSites.filter((s) => s.sectionId !== ADULT_SECTION_ID);
}

export function getSite(slug: string, adultUnlocked: boolean): Site | undefined {
  const s = siteBySlug.get(slug);
  if (!s) return undefined;
  if (s.sectionId === ADULT_SECTION_ID && !adultUnlocked) return undefined;
  return s;
}

export function getSection(id: string, adultUnlocked: boolean): Section | undefined {
  if (id === ADULT_SECTION_ID && !adultUnlocked) return undefined;
  return sectionById.get(id);
}

/** Remove every adult site name / host from a text (used to scrub LLM replies). */
export function scrubAdult(text: string): string {
  let out = text;
  for (const name of adultNames) {
    if (name.length > 2) out = out.split(name).join("[locked 18+ site]");
  }
  for (const host of adultHosts) {
    if (host) out = out.split(host).join("[locked 18+ site]");
  }
  return out;
}

const SECTION_KEYWORDS: Record<string, string[]> = {
  ai: ["ai", "artificial intelligence", "chatbot", "chatbots"],
  movies: ["movie", "movies", "film", "films", "tv", "television", "shows", "streaming"],
  music: ["music", "song", "songs", "audio", "spotify"],
  anime: ["anime"],
  books: ["book", "books", "comic", "comics", "read", "reading"],
  novels: ["novel", "novels", "webnovel", "light novel", "fanfiction", "fanfic", "audiobook"],
  manga: ["manga"],
  manhwa: ["manhwa"],
  manhua: ["manhua"],
  games: ["game", "games", "gaming", "play"],
  software: ["software", "app", "apps", "tool", "tools"],
  news: ["news"],
  learn: ["learn", "learning", "study", "course", "courses", "education", "lookup", "dictionary", "wikipedia"],
  shopping: ["shop", "shopping", "deal", "deals", "buy", "store"],
  sports: ["sport", "sports", "cricket", "football", "score"],
  food: ["food", "recipe", "recipes", "cook", "cooking"],
  travel: ["travel", "flight", "flights", "hotel", "hotels", "trip"],
  jobs: ["job", "jobs", "money", "earn", "career", "freelance"],
  images: ["image", "images", "wallpaper", "wallpapers", "photo", "photos"],
  downloads: ["download", "downloads", "free download"],
  adult: ["adult", "porn", "sex", "nsfw", "18+"],
};

// Intent/generic words carry no matching signal ("play" must not match games,
// "free" is a filter, not a match term — it already filters the pool).
const STOP_TOKENS = new Set([
  "free", "play", "listen", "watch", "song", "songs", "music",
  "news", "website", "websites", "site", "sites", "best", "top", "show", "find",
  "get", "please", "the", "a", "an", "for", "to", "of", "and", "or", "in", "on",
  "me", "my", "i", "want", "need", "some", "any", "is", "are", "can", "you",
  "nyra", "hey", "hi", "hello", "app", "apps", "by",
]);

function tokenize(q: string): string[] {
  return q.toLowerCase().replace(/[^a-z0-9+ #]/g, " ").split(/\s+/)
    .filter((t) => t.length > 1 && !STOP_TOKENS.has(t));
}

export function scoreSite(site: Site, tokens: string[], sectionBoost: Set<string>): number {
  const name = site.name.toLowerCase();
  const desc = site.desc.toLowerCase();
  const tags = site.tags.map((t) => t.toLowerCase());
  const section = sectionById.get(site.sectionId)?.title.toLowerCase() ?? "";
  let score = 0;
  for (const tok of tokens) {
    if (name === tok) score += 30;
    else if (name.includes(tok)) score += 15;
    if (tags.some((t) => t === tok)) score += 10;
    else if (tags.some((t) => t.includes(tok))) score += 5;
    if (desc.includes(tok)) score += 3;
    if (section.includes(tok)) score += 4;
  }
  if (sectionBoost.has(site.sectionId)) score += 12;
  // Coding intent: sites actually tagged Code/Coding outrank loose matches.
  if (tokens.some((t) => ["coding", "code", "programming", "developer", "dev"].includes(t))) {
    if (tags.some((t) => /code|coding/i.test(t))) score += 15;
  }
  return score;
}

/** Kind filter: an image request must not return video generators (and vice
 *  versa). A site is image-kind when a tag says so ("AI images", "Art");
 *  video-kind when a tag mentions video. Neutral sites pass either way. */
function kindMismatch(site: Site, tokens: string[]): boolean {
  const wantsImage = tokens.some((t) => ["image", "images", "picture", "pictures", "photo", "photos", "art", "drawing", "draw"].includes(t));
  const wantsVideo = tokens.some((t) => ["video", "videos", "movie", "movies", "film", "films"].includes(t));
  if (wantsImage === wantsVideo) return false;
  const tags = site.tags.map((t) => t.toLowerCase());
  // "Image to video" is a video tool, not an image tool — only tags that mean
  // image output count as image-kind.
  const isImageKind = tags.some((t) => /^(ai images|images|art|photos?)$/.test(t.trim()) || /image generation/.test(t));
  const isVideoKind = tags.some((t) => /video|movie|film/.test(t));
  if (wantsImage && isVideoKind && !isImageKind) return true;
  if (wantsVideo && isImageKind && !isVideoKind) return true;
  return false;
}

/** Dedicated image generators in the catalog: sites tagged "AI images" or
 *  "Image generation" — Bing Image Creator and Leonardo AI. General
 *  assistants that merely *can* generate images (Gemini, Copilot, Grok —
 *  tagged "Chat"/"Images") are NOT dedicated generators. */
function isImageGeneratorSite(site: Site): boolean {
  return site.tags.some((t) => /ai images|image generation/i.test(t));
}

/** Dedicated AI video generators in the catalog: sites tagged "AI video" or
 *  "Video generation" — Kling AI, Luma Dream Machine and Runway. A video
 *  host (Dailymotion, tagged "Video") or a music maker (Suno, tagged
 *  "AI music") is NOT a video generator, even though it scores on the
 *  "video" token. Adult "Hentai video" tags do not match either. */
function isVideoGeneratorSite(site: Site): boolean {
  return site.tags.some((t) => /ai video|video generation/i.test(t));
}

/** Generator intent: "image generator" / "video generator" / "generate a
 *  video" must return dedicated generators of that kind only — never a
 *  general chatbot that happens to do images on the side, and never a
 *  video host or music maker that happens to match the "video" token.
 *  Falls back to the full pool when the catalog has no generator for the
 *  query, so NYRA/search never goes empty. */
function generatorOnlyPool(pool: Site[], tokens: string[]): Site[] {
  const wantsGenerator = tokens.some((t) => ["generator", "generators", "generate", "generating", "generation"].includes(t));
  if (!wantsGenerator) return pool;
  const wantsImage = tokens.some((t) => ["image", "images", "picture", "pictures", "photo", "photos", "art", "artwork"].includes(t));
  const wantsVideo = tokens.some((t) => ["video", "videos", "movie", "movies", "film", "films"].includes(t));
  if (wantsImage && !wantsVideo) {
    const gens = pool.filter(isImageGeneratorSite);
    return gens.length > 0 ? gens : pool;
  }
  if (wantsVideo && !wantsImage) {
    const gens = pool.filter(isVideoGeneratorSite);
    return gens.length > 0 ? gens : pool;
  }
  return pool;
}

/** Search the catalog. Functional queries like "free coding websites" work:
 *  "free" filters to free sites, section keywords boost the matching section. */
export function searchSites(query: string, adultUnlocked: boolean, limit = 50): Site[] {
  const q = query.trim().toLowerCase();
  if (!q) return visibleSites(adultUnlocked).slice(0, limit);
  const tokens = tokenize(q);
  const freeOnly = /\bfree\b/.test(q);
  if (tokens.length === 0) {
    // Query was only generic words (e.g. "free websites") — return the pool.
    return pool0(freeOnly, adultUnlocked).slice(0, limit);
  }
  const sectionBoost = sectionBoostFor(tokens);
  const pool = generatorOnlyPool(pool0(freeOnly, adultUnlocked).filter((s) => !kindMismatch(s, tokens)), tokens);
  const scored = pool
    .map((s) => ({ s, score: scoreSite(s, tokens, sectionBoost) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.s.name.localeCompare(b.s.name));
  // "coding" intent: also surface coding-tagged sites even on partial matches.
  return scored.slice(0, limit).map((x) => x.s);
}

/** Section boost from cleaned tokens only (never from raw intent verbs). */
function sectionBoostFor(tokens: string[]): Set<string> {
  const hay = " " + tokens.join(" ") + " ";
  const boost = new Set<string>();
  for (const [id, words] of Object.entries(SECTION_KEYWORDS)) {
    if (words.some((w) => hay.includes(" " + w + " "))) boost.add(id);
  }
  return boost;
}

function pool0(freeOnly: boolean, adultUnlocked: boolean): Site[] {
  return visibleSites(adultUnlocked).filter((s) => !freeOnly || s.free);
}

/** Match a chat message against the catalog for NYRA picks. */
export function matchSites(message: string, adultUnlocked: boolean, limit = 5): Site[] {
  const tokens = tokenize(message);
  if (tokens.length === 0) return [];
  const sectionBoost = sectionBoostFor(tokens);
  const pool = generatorOnlyPool(visibleSites(adultUnlocked).filter((s) => !kindMismatch(s, tokens)), tokens);
  return pool
    .map((s) => ({ s, score: scoreSite(s, tokens, sectionBoost) }))
    .filter((x) => x.score >= 5)
    .sort((a, b) => b.score - a.score || a.s.name.localeCompare(b.s.name))
    .slice(0, limit)
    .map((x) => x.s);
}

export function featuredSites(adultUnlocked = false): Site[] {
  const pool = visibleSites(adultUnlocked);
  const hot = pool.filter((s) => s.badge === "hot" || s.badgeText);
  const rest = pool.filter((s) => s.badge !== "hot" && !s.badgeText);
  return [...hot, ...rest].slice(0, 12);
}

/** Recently added to NexLume — a fixed curated order in code (the data has no
 *  dates, so no fake dates are shown anywhere). */
export const RECENT_SLUGS = [
  "huggingface", "perplexity", "claude", "deepseek", "mangaplus", "mangadex",
  "webnovel", "audible", "librevox", "notion", "canva", "duolingo",
];
export function recentlyAdded(adultUnlocked = false): Site[] {
  return RECENT_SLUGS
    .map((slug) => getSite(slug, adultUnlocked))
    .filter((s): s is Site => Boolean(s));
}

/** Deterministic daily pick: hash of YYYY-MM-DD over the public catalog. */
export function dailySite(dateStr: string, adultUnlocked = false): { site: Site; dayIndex: number } {
  const pool = visibleSites(adultUnlocked);
  let h = 0;
  for (let i = 0; i < dateStr.length; i++) h = (h * 31 + dateStr.charCodeAt(i)) >>> 0;
  const dayIndex = h % pool.length;
  return { site: pool[dayIndex], dayIndex };
}

/** Use-case pages — curated lists drawn ONLY from the real catalog. */
export const USE_CASES: { id: string; title: string; blurb: string; pick: (s: Site) => boolean; limit: number }[] = [
  { id: "students", title: "For Students", blurb: "Study, learn and read — free tools for coursework and exams.", pick: (s) => s.sectionId === "learn" || s.tags.some((t) => /learn|study|education|course/i.test(t)) || ["Duolingo", "Khan Academy", "Coursera"].includes(s.name), limit: 12 },
  { id: "developers", title: "For Developers", blurb: "Code, build and ship — the coding collection plus dev tools.", pick: (s) => s.tags.some((t) => /code|coding/i.test(t)) || s.name === "GitHub" || s.name === "Hugging Face" || s.sectionId === "software", limit: 12 },
  { id: "creators", title: "For Creators", blurb: "Make videos, art, music and posts — tools for creators.", pick: (s) => ["Canva", "CapCut", "Pixabay", "Pexels", "Unsplash", "YouTube", "Spotify"].includes(s.name) || s.sectionId === "images" || s.sectionId === "music", limit: 12 },
  { id: "readers", title: "For Readers", blurb: "Novels, manga, manhwa and audiobooks to get lost in.", pick: (s) => ["novels", "manga", "manhwa", "manhua", "books"].includes(s.sectionId), limit: 12 },
  { id: "movie-lovers", title: "For Movie Lovers", blurb: "Watch films and shows, and keep up with what's trending.", pick: (s) => ["movies", "anime", "news"].includes(s.sectionId), limit: 12 },
  { id: "gamers", title: "For Gamers", blurb: "Play free games and follow the gaming world.", pick: (s) => s.sectionId === "games", limit: 12 },
];

export function getUseCaseSites(id: string, adultUnlocked = false): Site[] {
  const uc = USE_CASES.find((u) => u.id === id);
  if (!uc) return [];
  return visibleSites(adultUnlocked).filter(uc.pick).slice(0, uc.limit);
}

/** Strip emoji from group titles (catalog group titles carry emoji; UI uses clean SVG icons). */
export function cleanTitle(title: string): string {
  return title.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "").trim();
}

export { siteInitials, faviconUrl } from "../lib/siteMeta";

/** A site is a Coding site when tagged Code/Coding, or GitHub / Hugging Face. */
export function isCodingSite(s: { tags: string[]; name: string }): boolean {
  return s.tags.some((t) => /code|coding/i.test(t)) || s.name === "GitHub" || s.name === "Hugging Face";
}

export function novelGroups(): { title: string; sites: Site[]; emptyNote?: string }[] {
  const groups = catalog.groups?.novels ?? [];
  const seen = new Set<string>();
  return groups.map((g) => {
    const sites = g.names
      .map((n) => siteByName.get(n))
      .filter((s): s is Site => !!s && s.sectionId === "novels" && !seen.has(s.slug));
    for (const s of sites) seen.add(s.slug);
    // A shelf whose sites all already appear in an earlier shelf keeps its
    // heading with an honest note instead of showing the same cards twice.
    const emptyNote = sites.length === 0
      ? "Light novels live on Webnovel, Wuxiaworld and NovelUpdates — see the Webnovels shelf above."
      : undefined;
    return { title: cleanTitle(g.title), sites, emptyNote };
  });
}

/** Date helpers for Daily Discovery (kept here so pages stay pure for lint). */
export function todayISO(): string { return new Date().toISOString().slice(0, 10); }
export function shiftDayISO(iso: string, days: number): string {
  return new Date(new Date(iso + "T00:00:00Z").getTime() + days * 86400000).toISOString().slice(0, 10);
}
