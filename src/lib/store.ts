// Client-side local state. Everything here lives on this device only.
import { recordVisit } from "./progress";

export function lsGet<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : (JSON.parse(v) as T);
  } catch { return fallback; }
}
export function lsSet(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* full/blocked */ }
}

// --- Guest id: guest bookmarks are scoped by this id ---
export function guestId(): string {
  let id = lsGet<string | null>("nexlume:guestId", null);
  if (!id) {
    id = "guest-" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    lsSet("nexlume:guestId", id);
  }
  return id;
}

// --- Bookmarks: personal when signed in, guest otherwise; merged on login ---
export function bookmarkKey(): string {
  const email = lsGet<string | null>("nexlume:sessionEmail", null);
  return email ? `nexlume:bookmarks:${email}` : `nexlume:bookmarks:${guestId()}`;
}
export function getBookmarks(): string[] { return lsGet<string[]>(bookmarkKey(), []); }
export function toggleBookmark(slug: string): string[] {
  const cur = getBookmarks();
  const next = cur.includes(slug) ? cur.filter((s) => s !== slug) : [...cur, slug];
  lsSet(bookmarkKey(), next);
  return next;
}
export function mergeGuestBookmarks(email: string) {
  const guest = lsGet<string[]>(`nexlume:bookmarks:${guestId()}`, []);
  if (guest.length === 0) return;
  const mine = lsGet<string[]>(`nexlume:bookmarks:${email}`, []);
  lsSet(`nexlume:bookmarks:${email}`, Array.from(new Set([...mine, ...guest])));
}

// --- Click counts (Trending is derived from these; no fake numbers) ---
// Every Visit tap is also a discovery for streaks/XP/collections
// (progress.ts is standalone — no import cycle back into this file).
export function recordClick(slug: string) {
  const counts = lsGet<Record<string, number>>("nexlume:clicks", {});
  counts[slug] = (counts[slug] ?? 0) + 1;
  lsSet("nexlume:clicks", counts);
  try { recordVisit(slug); } catch { /* progress must never break a visit */ }
}
export function getClicks(): Record<string, number> { return lsGet<Record<string, number>>("nexlume:clicks", {}); }

/** Open an external site in a NEW tab, keeping NexLume open.
 *  Uses a real anchor activation (a temporary <a target="_blank">
 *  + .click()) instead of window.open: some mobile browsers treat
 *  window.open(url, "_blank", "noopener,noreferrer") as a popup /
 *  new-window request that falls back to the CURRENT tab when the
 *  browser won't open a new window — live taps on hero slides and
 *  Visit buttons were leaving NexLume instead of opening a new tab
 *  (7 Dec 2026, live-served code already had "_blank" everywhere,
 *  no <base>, no service worker, no click interceptor). A real anchor
 *  tap is the mechanism browsers honour most reliably for a new tab.
 *  Must run synchronously inside the tap handler so it keeps the user
 *  gesture; it never falls back to a same-tab navigation. */
export function openSite(url: string) {
  try {
    const a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    // Off-screen, not display:none — some browsers ignore clicks on
    // fully hidden elements.
    a.style.cssText = "position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;";
    document.body.appendChild(a);
    a.click();
    a.remove();
  } catch { /* never break the tap */ }
}

// --- NYRA mood / trust (numbers never shown in the UI, only tone changes) ---
export const RUDE_WORDS = ["stupid", "idiot", "dumb", "shut up", "hate you", "useless", "bitch", "damn you", "fuck you", "suck", "moron", "loser", "ugly", "annoying"];
export const KIND_WORDS = ["thank", "thanks", "please", "love you", "great", "awesome", "amazing", "nice", "good job", "well done", "cute", "sweet", "wonderful"];
export function adjustMood(message: string): { mood: number; trust: number } {
  const m = lsGet("nexlume:nyraMood", { mood: 55, trust: 45 });
  const low = message.toLowerCase();
  if (RUDE_WORDS.some((w) => low.includes(w))) { m.trust = Math.max(0, m.trust - 12); m.mood = Math.max(0, m.mood - 10); }
  else if (KIND_WORDS.some((w) => low.includes(w))) { m.trust = Math.min(100, m.trust + 6); m.mood = Math.min(100, m.mood + 5); }
  else { m.trust = Math.min(100, m.trust + 1); }
  lsSet("nexlume:nyraMood", m);
  return m;
}
export function getMood(): { mood: number; trust: number } {
  return lsGet("nexlume:nyraMood", { mood: 55, trust: 45 });
}

// --- 18+ unlock: sessionStorage only — cleared when the tab closes, fresh visit locks again ---
export function isAdultUnlocked(): boolean {
  try { return sessionStorage.getItem("nexlume:adultUnlocked") === "1"; } catch { return false; }
}
export function setAdultUnlocked(v: boolean) {
  try {
    if (v) sessionStorage.setItem("nexlume:adultUnlocked", "1");
    else sessionStorage.removeItem("nexlume:adultUnlocked");
  } catch { /* ignore */ }
}

// --- Language + theme ---
export function getLang(): string { return lsGet<string>("nexlume:lang", "en"); }
export function setLang(code: string) { lsSet("nexlume:lang", code); }
export function getTheme(): "dark" | "light" { return lsGet<"dark" | "light">("nexlume:theme", "dark"); }
export function setTheme(t: "dark" | "light") { lsSet("nexlume:theme", t); }

// --- Recent searches (deletable, like a normal app) ---
export function getRecentSearches(): string[] { return lsGet<string[]>("nexlume:recentSearches", []); }
export function pushRecentSearch(q: string) {
  const cur = getRecentSearches().filter((s) => s.toLowerCase() !== q.toLowerCase());
  lsSet("nexlume:recentSearches", [q, ...cur].slice(0, 8));
}
export function removeRecentSearch(q: string) {
  lsSet("nexlume:recentSearches", getRecentSearches().filter((s) => s !== q));
}
export function clearRecentSearches() { lsSet("nexlume:recentSearches", []); }

// --- Ludo progress ---
export type LudoProgress = { laps: number; discovered: string[]; badges: string[]; gamesPlayed: number };
export function getLudo(): LudoProgress {
  return lsGet<LudoProgress>("nexlume:ludo", { laps: 0, discovered: [], badges: [], gamesPlayed: 0 });
}
export function saveLudo(p: LudoProgress) { lsSet("nexlume:ludo", p); }

// --- Suggest-a-website review queue (local only, never auto-published) ---
export type Suggestion = { name: string; url: string; category: string; why: string; at: string };
export function getSuggestions(): Suggestion[] { return lsGet<Suggestion[]>("nexlume:suggestions", []); }
export function addSuggestion(s: Suggestion) {
  lsSet("nexlume:suggestions", [s, ...getSuggestions()].slice(0, 50));
}
