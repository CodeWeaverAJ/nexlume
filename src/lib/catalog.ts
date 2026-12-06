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

/** Recently added to NexLume — canonical rule: badge === "new" in the
 *  catalog (adult sites included only when unlocked). */
export function recentlyAdded(adultUnlocked = false): Site[] {
  return visibleSites(adultUnlocked).filter((s) => s.badge === "new");
}

/** Daily Discovery — canonical pick logic, verified against the original's
 *  captured render (1 Dec 2026 = Reuters day 21, 2 Dec = Wattpad day 22,
 *  3 Dec = Allrecipes day 23 of 118): sites sorted by a SIGNED 32-bit
 *  h*31+charCode hash of the site NAME (not the slug), indexed by the
 *  absolute UTC day number mod pool size. Same site all day for everyone,
 *  no repeats until the pool cycles. Free-only narrows the pool. */
function hashStr(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}
function dailyPool(adultUnlocked: boolean, freeOnly: boolean): Site[] {
  const pool = visibleSites(adultUnlocked).filter((s) => !freeOnly || s.free);
  return [...pool].sort((a, b) => hashStr(a.name) - hashStr(b.name));
}
export function dailySite(dateStr: string, adultUnlocked = false, freeOnly = false): { site: Site; dayIndex: number; dayNumber: number; poolSize: number } {
  const pool = dailyPool(adultUnlocked, freeOnly);
  const day = Math.floor(new Date(dateStr + "T00:00:00Z").getTime() / 86400000);
  const dayIndex = ((day % pool.length) + pool.length) % pool.length;
  return { site: pool[dayIndex], dayIndex, dayNumber: dayIndex + 1, poolSize: pool.length };
}

/** The 8 canonical Trending entries: each links to that site's own
 *  trending/new page (its `fresh` URL), with the label + note the
 *  original marquee cards show. */
export const TRENDING: { slug: string; label: string; note: string }[] = [
  { slug: "youtube", label: "YouTube Trending", note: "Videos" },
  { slug: "crunchyroll", label: "Trending anime", note: "Crunchyroll" },
  { slug: "steam", label: "New on Steam", note: "Games" },
  { slug: "google-news", label: "Top news", note: "Google News" },
  { slug: "spotify", label: "New music", note: "Spotify" },
  { slug: "itch-io", label: "Newest indie games", note: "itch.io" },
  { slug: "myanimelist", label: "Top anime", note: "MyAnimeList" },
  { slug: "open-library", label: "Trending books", note: "Open Library" },
];
export function trendingSites(adultUnlocked = false): { site: Site; label: string; note: string }[] {
  const out: { site: Site; label: string; note: string }[] = [];
  for (const t of TRENDING) {
    const site = getSite(t.slug, adultUnlocked);
    if (site) out.push({ site, label: t.label, note: t.note });
  }
  return out;
}

/** AI Tools groups — canonical 8 job groups in fixed order. Membership is
 *  by tag, checked in the priority below (Coding before Chat, so DeepSeek
 *  lands in Coding AI; every one of the 17 AI sites lands in exactly one
 *  group, so there is no tail grid). */
export const AI_GROUPS: { title: string; blurb: string; match: (s: Site) => boolean }[] = [
  { title: "AI Chatbots", blurb: "Chat, answers and everyday help", match: (s) => s.tags.some((t) => /^chat$/i.test(t)) },
  { title: "Image AI", blurb: "Make pictures and art from a sentence", match: (s) => s.tags.some((t) => /ai images/i.test(t)) },
  { title: "Video AI", blurb: "Turn text and images into video", match: (s) => s.tags.some((t) => /ai video/i.test(t)) },
  { title: "Coding AI", blurb: "Write and fix code with AI", match: (s) => s.tags.some((t) => /coding/i.test(t)) },
  { title: "Voice AI", blurb: "Voices, narration and text to speech", match: (s) => s.tags.some((t) => /voice/i.test(t)) },
  { title: "Music AI", blurb: "Songs and music made by AI", match: (s) => s.tags.some((t) => /ai music/i.test(t)) },
  { title: "Research AI", blurb: "Answers with sources, from your own notes", match: (s) => s.tags.some((t) => /research|search/i.test(t)) },
  { title: "AI Models & Playgrounds", blurb: "Open models to try and build with", match: (s) => s.tags.some((t) => /open models|playground|many models/i.test(t)) },
];
export function aiGroups(adultUnlocked = false): { title: string; blurb: string; sites: Site[] }[] {
  const pool = (sectionById.get("ai")?.sites ?? []).filter((s) => adultUnlocked || s.sectionId !== ADULT_SECTION_ID);
  const placed = new Set<string>();
  // Coding is checked before Chat so DeepSeek (Chat + Coding) lands in
  // Coding AI; otherwise the group would be empty.
  const order = ["Coding AI", "AI Chatbots", "Image AI", "Video AI", "Voice AI", "Music AI", "Research AI", "AI Models & Playgrounds"];
  const groups = order.map((title) => {
    const def = AI_GROUPS.find((g) => g.title === title)!;
    const sites = pool.filter((s) => !placed.has(s.slug) && def.match(s));
    for (const s of sites) placed.add(s.slug);
    return { title: def.title, blurb: def.blurb, sites };
  });
  const tail = pool.filter((s) => !placed.has(s.slug));
  return tail.length > 0 ? [...groups, { title: "More AI tools", blurb: "The rest of the AI section", sites: tail }] : groups;
}

/** Use-case guides — the canonical 6, with the original's titles, blurbs
 *  and site lists, looked up in the real catalog at render (a name drops
 *  off if it is absent). The per-site "Why it's here" notes are short
 *  guide-specific reasons written for this port — the inspection recorded
 *  that each entry has one, but not its exact wording. */
export type UseCase = {
  id: string; title: string; blurb: string; icon: string;
  sites: { name: string; why: string }[];
};
export const USE_CASES: UseCase[] = [
  {
    id: "freelance-designer", title: "Best tools for a freelance designer", icon: "sparkle",
    blurb: "Concept art, free photos, moodboards and subscription-savers — the kit a working designer actually opens every day.",
    sites: [
      { name: "Leonardo AI", why: "Concept art and moodboards in minutes, free to start." },
      { name: "Bing Image Creator", why: "Free AI images for quick mockups and client pitches." },
      { name: "Unsplash", why: "Free high-quality photos for any brief." },
      { name: "Pexels", why: "Free photos and video clips for designs and decks." },
      { name: "Pixabay", why: "Free images, vectors and footage without a subscription." },
      { name: "Pinterest", why: "Moodboards and references — where every brief starts." },
      { name: "AlternativeTo", why: "Find a free alternative before paying for a tool." },
      { name: "Product Hunt", why: "Spot the new design tools before your clients do." },
    ],
  },
  {
    id: "student", title: "Everything a student needs", icon: "grad",
    blurb: "Free lessons, free books and an AI that studies your own notes — the whole semester without paying for a single app.",
    sites: [
      { name: "Khan Academy", why: "Free structured lessons for almost every subject." },
      { name: "NotebookLM", why: "An AI that studies your own notes and answers from them." },
      { name: "Wikipedia", why: "The first stop for any topic, free forever." },
      { name: "Perplexity", why: "Answers with real sources for essays and assignments." },
      { name: "ChatGPT", why: "Explains anything, drafts anything, any hour." },
      { name: "Project Gutenberg", why: "Free classic books for reading lists." },
      { name: "Open Library", why: "Borrow books online instead of buying them." },
      { name: "Duolingo", why: "Free language practice between classes." },
      { name: "Anna's Archive", why: "The big free library when a book is nowhere else." },
    ],
  },
  {
    id: "learn-python", title: "Learn Python for free", icon: "code",
    blurb: "A complete free path: structured courses first, then real code to read, then AI help when you're stuck.",
    sites: [
      { name: "freeCodeCamp", why: "The free structured path — lessons and practice in one place." },
      { name: "Khan Academy", why: "Programming basics explained simply, free." },
      { name: "Coursera", why: "University-style Python courses with free audit." },
      { name: "edX", why: "More university Python courses to audit free." },
      { name: "GitHub", why: "Real code to read and learn from." },
      { name: "ChatGPT", why: "Explains your errors and writes example code." },
      { name: "DeepSeek", why: "Free AI help when you're stuck on code." },
      { name: "Hugging Face", why: "Real Python projects and models to explore." },
    ],
  },
  {
    id: "video-creators", title: "Tools for video creators", icon: "film",
    blurb: "AI video, voiceovers, original music and free footage — a small studio that fits in a browser tab.",
    sites: [
      { name: "Runway", why: "AI video generation and editing in the browser." },
      { name: "Kling AI", why: "Text-to-video clips for shorts and b-roll." },
      { name: "Luma Dream Machine", why: "Turns images into moving video shots." },
      { name: "ElevenLabs", why: "Realistic voiceovers without a microphone." },
      { name: "Suno", why: "Original background music made by AI." },
      { name: "Leonardo AI", why: "Thumbnails and concept art for videos." },
      { name: "Pexels", why: "Free stock footage for any edit." },
      { name: "YouTube", why: "Where the videos go — and where to study what works." },
    ],
  },
  {
    id: "job-earn", title: "Find a job and earn online", icon: "trend",
    blurb: "The job boards that matter in India and worldwide, plus the free skills and first-investment steps that turn a job into income that grows.",
    sites: [
      { name: "Naukri", why: "India's biggest job board — the first stop." },
      { name: "Indeed", why: "Worldwide job listings in one search." },
      { name: "LinkedIn Jobs", why: "Jobs plus the network that gets you hired." },
      { name: "freeCodeCamp", why: "Free skills that actually get you hired." },
      { name: "GitHub", why: "A portfolio employers can see." },
      { name: "Product Hunt", why: "Spot new products and side-project ideas early." },
      { name: "Moneycontrol", why: "Track markets and money news in India." },
      { name: "Groww", why: "First investments, explained simply." },
    ],
  },
  {
    id: "anime-manga-manhwa", title: "For anime, manga & manhwa fans", icon: "book",
    blurb: "Watch legally, track everything, and read the big series the same day as Japan — anime, manga, manhwa and manhua kept in their own lanes.",
    sites: [
      { name: "Crunchyroll", why: "Legal anime streaming, simulcast with Japan." },
      { name: "MyAnimeList", why: "Track everything you watch, with ratings." },
      { name: "AniList", why: "A cleaner tracker with great recommendations." },
      { name: "MangaDex", why: "The big free manga library." },
      { name: "MANGA Plus", why: "Official manga, free and same-day as Japan." },
      { name: "WEBTOON", why: "The home of webtoons and manhwa." },
      { name: "Asura Scans", why: "Scanlations of the big manhwa series." },
      { name: "Nyaa", why: "Torrents for anime the legal sites don't carry." },
    ],
  },
];

export function getUseCaseSites(id: string, adultUnlocked = false): { site: Site; why: string }[] {
  const uc = USE_CASES.find((u) => u.id === id);
  if (!uc) return [];
  return uc.sites
    .map(({ name, why }) => ({ site: siteByName.get(name), why }))
    .filter((x): x is { site: Site; why: string } => x.site !== undefined && (adultUnlocked || x.site.sectionId !== ADULT_SECTION_ID));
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
