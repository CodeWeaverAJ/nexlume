// Streaks, XP & levels, and Collections — all local-only, all real.
// Everything here is derived from the user's own activity on this
// device: visits (via recordClick), Ludo laps, and the Ludo discovered
// list. No accounts, no backend, no fake numbers: a streak counts only
// days the user actually visited something, XP counts only real visits,
// and a collection counts only sites the user really opened.
import { sections, allSites, siteBySlug, type Site } from "./catalog";

const KEY = "nexlume:progress";

export type ProgressEventDetail = {
  gained: number;
  isNew: boolean;
  levelUp?: { level: number; name: string };
  completed?: { id: string; title: string }[];
  /** True when this visit is the first activity of a new streak day
   *  (streak started or continued) — the UI lights the flame for it. */
  streakDay?: boolean;
  /** Current streak after this visit. */
  streak?: number;
};

export type Progress = {
  xp: number;
  /** slug -> local date (YYYY-MM-DD) it was first discovered. */
  discovered: Record<string, string>;
  /** slug -> local date repeat XP was last given for it. */
  repeatDay: Record<string, string>;
  /** local dates with any activity, ascending. */
  days: string[];
  /** consecutive-day streak ending at the last activity day. */
  streak: number;
  /** Ludo laps already paid 25 XP for. */
  lapsAwarded: number;
  /** highest level already celebrated (so a level-up toasts once). */
  seenLevel: number;
  /** collection ids already celebrated. */
  seenCollections: string[];
  migrated: boolean;
};

/** Local calendar day (device timezone), YYYY-MM-DD. */
export function localDay(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function dayDiff(a: string, b: string): number {
  const pa = a.split("-").map(Number);
  const pb = b.split("-").map(Number);
  const ta = new Date(pa[0], pa[1] - 1, pa[2]).getTime();
  const tb = new Date(pb[0], pb[1] - 1, pb[2]).getTime();
  return Math.round((tb - ta) / 86400000);
}

function lsGet<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : (JSON.parse(v) as T);
  } catch { return fallback; }
}
function lsSet(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* full/blocked */ }
}

// --- Levels: cumulative XP thresholds. Names stay minimal/professional. ---
export const LEVELS = [
  { level: 1, name: "Explorer", xp: 0 },
  { level: 2, name: "Scout", xp: 100 },
  { level: 3, name: "Pathfinder", xp: 250 },
  { level: 4, name: "Hunter", xp: 500 },
  { level: 5, name: "Master Explorer", xp: 1000 },
] as const;

export function levelFor(xp: number): {
  level: number; name: string; cur: number;
  next: { level: number; name: string; xp: number } | null;
  into: number; needed: number; pct: number;
} {
  let cur: (typeof LEVELS)[number] = LEVELS[0];
  let next: (typeof LEVELS)[number] | null = null;
  for (let i = 0; i < LEVELS.length; i++) {
    if (xp >= LEVELS[i].xp) { cur = LEVELS[i]; next = LEVELS[i + 1] ?? null; }
  }
  const into = xp - cur.xp;
  const needed = next ? next.xp - cur.xp : 0;
  return { level: cur.level, name: cur.name, cur: cur.xp, next, into, needed, pct: next ? Math.min(1, into / needed) : 1 };
}

// --- Collections: one set per section family + the whole public catalog.
// Adults Only is never a collection (locked content, not a set to chase). ---
export type CollectionDef = { id: string; title: string; blurb: string; slugs: string[] };

function sectionSlugs(id: string): string[] {
  return (sections.find((s) => s.id === id)?.sites ?? []).map((s) => s.slug);
}

export const COLLECTIONS: CollectionDef[] = [
  { id: "ai", title: "AI Tools", blurb: "Every AI tool in the hub", slugs: sectionSlugs("ai") },
  { id: "novels", title: "Novels", blurb: "Every novel site in the hub", slugs: sectionSlugs("novels") },
  { id: "movies", title: "Movies & TV", blurb: "Every movies site in the hub", slugs: sectionSlugs("movies") },
  { id: "music", title: "Music", blurb: "Every music site in the hub", slugs: sectionSlugs("music") },
  {
    id: "manga-world", title: "Manga World", blurb: "Manga, manhwa and manhua, all of them",
    slugs: [...sectionSlugs("manga"), ...sectionSlugs("manhwa"), ...sectionSlugs("manhua")],
  },
  { id: "games", title: "Games", blurb: "Every games site in the hub", slugs: sectionSlugs("games") },
  { id: "learn", title: "Learn", blurb: "Every learning site in the hub", slugs: sectionSlugs("learn") },
  {
    id: "catalog", title: "Whole Catalog", blurb: "All 208 public sites in the hub",
    slugs: allSites.filter((s) => s.sectionId !== "adult").map((s) => s.slug),
  },
];

export const PUBLIC_TOTAL = COLLECTIONS.find((c) => c.id === "catalog")?.slugs.length ?? 0;

export type CollectionStatus = {
  id: string; title: string; blurb: string;
  collected: number; total: number; done: boolean;
  missing: Site[];
};

export function collectionStatus(p: Progress): CollectionStatus[] {
  return COLLECTIONS.map((c) => {
    const have = c.slugs.filter((s) => s in p.discovered);
    const missing = c.slugs
      .filter((s) => !(s in p.discovered))
      .map((s) => siteBySlug.get(s))
      .filter((s): s is Site => Boolean(s));
    return { id: c.id, title: c.title, blurb: c.blurb, collected: have.length, total: c.slugs.length, done: have.length === c.slugs.length && c.slugs.length > 0, missing };
  });
}

function emptyProgress(): Progress {
  return { xp: 0, discovered: {}, repeatDay: {}, days: [], streak: 0, lapsAwarded: 0, seenLevel: 1, seenCollections: [], migrated: false };
}

function load(): Progress {
  const p = lsGet<Progress | null>(KEY, null);
  if (p && typeof p.xp === "number" && p.discovered) return { ...emptyProgress(), ...p };
  return migrate();
}

/** First run: past visits already count. Clicks and Ludo discoveries
 *  seed the discovered set (10 XP each) and Ludo laps seed 25 XP each;
 *  the streak starts fresh today — past days can't be reconstructed,
 *  so nothing is invented about them. */
function migrate(): Progress {
  const p = emptyProgress();
  const clicks = lsGet<Record<string, number>>( "nexlume:clicks", {});
  const ludo = lsGet<{ laps?: number; discovered?: string[] }>("nexlume:ludo", {});
  const slugs = new Set([...Object.keys(clicks), ...(ludo.discovered ?? [])]);
  for (const s of slugs) {
    if (siteBySlug.get(s)) p.discovered[s] = "";
  }
  p.xp = Object.keys(p.discovered).length * 10 + (ludo.laps ?? 0) * 25;
  p.lapsAwarded = ludo.laps ?? 0;
  p.seenLevel = levelFor(p.xp).level;
  p.seenCollections = collectionStatus(p).filter((c) => c.done).map((c) => c.id);
  p.migrated = true;
  lsSet(KEY, p);
  return p;
}

function save(p: Progress) { lsSet(KEY, p); }

function emit(detail: ProgressEventDetail) {
  try { window.dispatchEvent(new CustomEvent<ProgressEventDetail>("nexlume:progress", { detail })); } catch { /* SSR */ }
}

function checkCelebrations(p: Progress, beforeDone: Set<string>): ProgressEventDetail["completed"] {
  const done = collectionStatus(p).filter((c) => c.done && !beforeDone.has(c.id));
  const newly = done.map((c) => ({ id: c.id, title: c.title }));
  for (const c of newly) if (!p.seenCollections.includes(c.id)) p.seenCollections.push(c.id);
  return newly.length > 0 ? newly : undefined;
}

/** Record a site visit: +10 XP the first time a site is discovered,
 *  +5 XP once per site per day after that. Updates the streak and
 *  returns what was earned (level-up / completed collections included). */
export function recordVisit(slug: string): ProgressEventDetail {
  const p = load();
  const today = localDay();
  const beforeLevel = levelFor(p.xp).level;
  const beforeDone = new Set(collectionStatus(p).filter((c) => c.done).map((c) => c.id));

  // Streak: consecutive days ending today. Yesterday continues it,
  // today repeats it, any longer gap restarts it at 1. A missed day
  // resets it — stated plainly in the UI.
  const last = p.days[p.days.length - 1];
  const isNewDay = last !== today;
  if (!last) p.streak = 1;
  else if (last === today) { /* streak unchanged */ }
  else if (dayDiff(last, today) === 1) p.streak += 1;
  else p.streak = 1;
  if (last !== today) p.days = [...p.days.slice(-370), today];

  let gained = 0;
  let isNew = false;
  if (!(slug in p.discovered)) {
    p.discovered[slug] = today;
    gained += 10;
    isNew = true;
  } else if (p.repeatDay[slug] !== today) {
    p.repeatDay[slug] = today;
    gained += 5;
  }
  p.xp += gained;

  const afterLevel = levelFor(p.xp).level;
  const completed = checkCelebrations(p, beforeDone);
  if (afterLevel > p.seenLevel) p.seenLevel = afterLevel;
  save(p);
  const detail: ProgressEventDetail = { gained, isNew, completed, streakDay: isNewDay, streak: p.streak };
  if (afterLevel > beforeLevel) detail.levelUp = { level: afterLevel, name: levelFor(p.xp).name };
  emit(detail);
  return detail;
}

/** Award 25 XP per finished Ludo lap not yet paid for. */
export function awardLap(laps: number): ProgressEventDetail {
  const p = load();
  const owed = Math.max(0, laps - p.lapsAwarded);
  if (owed === 0) return { gained: 0, isNew: false };
  const beforeLevel = levelFor(p.xp).level;
  const beforeDone = new Set(collectionStatus(p).filter((c) => c.done).map((c) => c.id));
  p.lapsAwarded = laps;
  p.xp += owed * 25;
  const afterLevel = levelFor(p.xp).level;
  const completed = checkCelebrations(p, beforeDone);
  if (afterLevel > p.seenLevel) p.seenLevel = afterLevel;
  save(p);
  const detail: ProgressEventDetail = { gained: owed * 25, isNew: false, completed };
  if (afterLevel > beforeLevel) detail.levelUp = { level: afterLevel, name: levelFor(p.xp).name };
  emit(detail);
  return detail;
}

/** Display streak: the stored streak counts through the last active
 *  day, so it still shows today if yesterday was active; if the last
 *  active day was longer ago than yesterday, the streak is broken (0). */
export function getSnapshot() {
  const p = load();
  const today = localDay();
  const last = p.days[p.days.length - 1];
  const streak = !last ? 0 : last === today || dayDiff(last, today) === 1 ? p.streak : 0;
  const lv = levelFor(p.xp);
  return {
    xp: p.xp,
    level: lv.level,
    levelName: lv.name,
    nextLevel: lv.next,
    xpInto: lv.into,
    xpNeeded: lv.needed,
    pct: lv.pct,
    streak,
    discoveredCount: Object.keys(p.discovered).length,
    totalPublic: PUBLIC_TOTAL,
    collections: collectionStatus(p),
  };
}

export type ProgressSnapshot = ReturnType<typeof getSnapshot>;
