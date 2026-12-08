"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLang } from "./LangProvider";
import { SearchIcon, TrashIcon, XIcon, StarIcon, StarFilled } from "./Icons";
import { SiteLogo } from "./SiteLogo";
import { getRecentSearches, pushRecentSearch, removeRecentSearch, clearRecentSearches, getBookmarks, toggleBookmark, recordClick, isAdultUnlocked } from "../lib/store";

/* First 4 canonical Trending entries, as chips (labels + slugs only —
 *  lib/catalog is server-only and must never be imported by a client
 *  component, because it carries the full catalog incl. Adults Only). */
const TRENDING_CHIPS = [
  { slug: "youtube", label: "YouTube Trending" },
  { slug: "crunchyroll", label: "Trending anime" },
  { slug: "steam", label: "New on Steam" },
  { slug: "google-news", label: "Top news" },
];

/* Canonical rotating placeholder examples, 2600ms — the original's
 * animated overlay: the input's placeholder attribute stays empty and
 * this overlay floats over the empty box, cycling until typing makes
 * it vanish. Curly quotes and trailing … exactly as in the original. */
const PLACEHOLDERS = [
  "Search anything…",
  "Try “free horror manga”…",
  "Try “AI that makes videos”…",
  "Try “live cricket scores”…",
  "Try “learn Python for free”…",
  "Try “trending anime”…",
];

type Dot = { x: number; y: number; s: number; c: string };
type SectionMeta = { id: string; title: string; count: number };
type SiteLite = { slug: string; name: string; home: string; fresh: string; search: string; desc: string; tags: string[]; free: boolean; badge: string; badgeText: string; init: string; sectionId: string };
type Results = { q: string; best: SiteLite[]; openAll: SiteLite[]; sections: Map<string, string> };

function RowStar({ slug, name }: { slug: string; name: string }) {
  const [saved, setSaved] = useState(() => typeof window === "undefined" ? false : getBookmarks().includes(slug));
  return (
    <button type="button" aria-label={saved ? `Remove ${name} from bookmarks` : `Bookmark ${name}`} aria-pressed={saved}
      onClick={() => setSaved(toggleBookmark(slug).includes(slug))}
      className={`shrink-0 rounded-full p-1.5 ${saved ? "text-[var(--lavender)]" : "text-[var(--muted)] hover:text-[var(--text)]"}`}>
      {saved ? <StarFilled size={16} /> : <StarIcon size={16} />}
    </button>
  );
}

/** Canonical home search: the results appear INLINE under the hero form
 *  (no separate results page) — the quoted query, "Best matches in
 *  NexLume" (max 8, scored), then "Or open “{q}” on every site" (link
 *  chips in catalog order, restricted by the category select and the
 *  18+ lock). On focus the dropdown shows recents, popular categories
 *  and trending chips; while typing it shows live site + category
 *  matches. Submit bursts the text into particles (750ms) and clears
 *  the box. */
export function HeroSearch() {
  const { t } = useLang();
  const [q, setQ] = useState("");
  const [ph, setPh] = useState(0);
  const [category, setCategory] = useState("all");
  const [sections, setSections] = useState<SectionMeta[]>([]);
  const [recent, setRecent] = useState<string[]>(() => typeof window === "undefined" ? [] : getRecentSearches());
  const [burst, setBurst] = useState<Dot[] | null>(null);
  const [focused, setFocused] = useState(false);
  const [live, setLive] = useState<SiteLite[] | null>(null);
  const [results, setResults] = useState<Results | null>(null);
  const [searching, setSearching] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  // The overlay cycles only while the box is empty — typing stops it.
  useEffect(() => {
    if (q !== "") return;
    const id = setInterval(() => setPh((p) => (p + 1) % PLACEHOLDERS.length), 2600);
    return () => clearInterval(id);
  }, [q]);
  useEffect(() => {
    fetch("/api/catalog?meta=1")
      .then((r) => r.json())
      .then((d) => setSections(d.sections ?? []))
      .catch(() => {});
  }, []);

  // Live matches while typing (debounced).
  useEffect(() => {
    if (!focused || q.trim().length < 2) { setLive(null); return; }
    const id = setTimeout(() => {
      fetch(`/api/catalog?q=${encodeURIComponent(q.trim())}&adultUnlocked=${isAdultUnlocked() ? 1 : 0}`)
        .then((r) => r.json())
        .then((d) => setLive((d.sites ?? []).slice(0, 5)))
        .catch(() => setLive(null));
    }, 200);
    return () => clearTimeout(id);
  }, [q, focused]);

  // Close the dropdown on an outside tap.
  useEffect(() => {
    if (!focused) return;
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setFocused(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [focused]);

  const sectionTitle = (id: string) => sections.find((s) => s.id === id)?.title ?? id;
  const catMatches = q.trim()
    ? sections.filter((s) => s.title.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 3)
    : [];

  async function go(query: string) {
    const query2 = query.trim();
    if (!query2 && category === "all") return;
    if (query2) { pushRecentSearch(query2); setRecent(getRecentSearches()); }
    // Particle-vanish burst (750ms): the search text dissolves into dots.
    const dots: Dot[] = Array.from({ length: 24 }, () => {
      const a = Math.random() * Math.PI * 2;
      const d = 40 + Math.random() * 70;
      return { x: Math.cos(a) * d, y: Math.sin(a) * d - 20, s: 3 + Math.random() * 5, c: Math.random() > 0.5 ? "#8b5cf6" : "#22d3ee" };
    });
    setBurst(dots);
    setTimeout(() => setBurst(null), 800);
    setFocused(false);
    if (!query2) {
      // Category only, no words: go to the category page.
      window.location.href = `/category/${encodeURIComponent(category)}`;
      return;
    }
    setQ("");
    setSearching(true);
    try {
      const sec = category === "all" ? "" : `&section=${encodeURIComponent(category)}`;
      const [bestRes, allRes] = await Promise.all([
        fetch(`/api/catalog?q=${encodeURIComponent(query2)}${sec}&adultUnlocked=${isAdultUnlocked() ? 1 : 0}`).then((r) => r.json()),
        fetch(`/api/catalog?adultUnlocked=${isAdultUnlocked() ? 1 : 0}${sec}`).then((r) => r.json()),
      ]);
      const secs = new Map<string, string>(((bestRes.sections ?? []) as SectionMeta[]).map((s) => [s.id, s.title]));
      const openAll = ((allRes.sites ?? []) as SiteLite[]).filter((s) => s.search && s.search.includes("{q}"));
      setResults({ q: query2, best: (bestRes.sites ?? []).slice(0, 8), openAll, sections: secs });
      setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    } catch {
      setResults({ q: query2, best: [], openAll: [], sections: new Map() });
    } finally {
      setSearching(false);
    }
  }

  const showDropdown = focused && !results;
  return (
    <div className="relative w-full max-w-[750px]" ref={boxRef}>
      {/* Search card: rounded-2xl, surface bg. Focus is the same slim
        *  lavender border + soft halo as the Freya composer — never the
        *  thick offset cyan rectangle the old global :focus-visible
        *  rule drew around the input (and the cycling placeholder
        *  overlay) on AJ's phone. */}
      <form onSubmit={(e) => { e.preventDefault(); go(q); }}
        className="flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-[0_1px_2px_rgb(4_2_12/0.5),0_10px_28px_-14px_rgb(4_2_12/0.75)] focus-within:border-[var(--lavender)]/70 focus-within:shadow-[0_0_0_3px_rgb(192_132_252/0.15)] sm:p-2.5">
        <SearchIcon size={19} className="shrink-0 text-[var(--muted)]" />
        <div className="relative min-w-0 flex-1">
          <input value={q} onChange={(e) => { setQ(e.target.value); if (results) setResults(null); }} placeholder=""
            onFocus={() => setFocused(true)}
            aria-label={t("search")} className="w-full min-w-0 bg-transparent text-[var(--text)] outline-none min-h-[44px] sm:min-h-[48px]" />
          {q === "" && (
            <span key={ph} aria-hidden="true"
              className="ph-cycle pointer-events-none absolute inset-y-0 left-0 right-0 flex items-center truncate text-[var(--muted)]">
              {PLACEHOLDERS[ph]}
            </span>
          )}
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label={t("categories")}
          className="hidden max-w-[11rem] shrink-0 truncate rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2 py-2 text-sm text-[var(--text)] sm:block">
          <option value="all">All categories</option>
          {sections.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
        </select>
        <button type="submit" className="btn-primary shrink-0 px-3 py-2 text-sm sm:px-5 sm:py-2.5">{t("search")}</button>
      </form>
      {burst && (
        <div className="pointer-events-none absolute inset-0 overflow-visible" aria-hidden="true">
          {burst.map((d, i) => (
            <span key={i} className="absolute left-1/2 top-1/2 rounded-full"
              style={{ width: d.s, height: d.s, background: d.c, animation: `particleBurst 750ms ease-out forwards`, ["--dx" as string]: `${d.x}px`, ["--dy" as string]: `${d.y}px` }} />
          ))}
        </div>
      )}

      {/* Focus dropdown: recents / popular categories / trending, or live matches. */}
      {showDropdown && (
        <div className="search-drop absolute inset-x-0 top-full z-30 mt-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left shadow-[0_1px_2px_rgb(4_2_12/0.5),0_10px_28px_-14px_rgb(4_2_12/0.75)]">
          {q.trim().length >= 2 ? (
            <>
              {live && live.length > 0 && (
                <div role="listbox" aria-label="Quick matches" className="space-y-1">
                  {live.map((s) => (
                    <Link key={s.slug} href={`/website/${s.slug}`} role="option" aria-selected="false"
                      className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-[var(--surface2)]">
                      <SiteLogo name={s.name} home={s.home} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold text-[var(--text)]">{s.name}</span>
                        <span className="block text-xs text-[var(--muted)]">{sectionTitle(s.sectionId)}</span>
                      </span>
                    </Link>
                  ))}
                </div>
              )}
              {catMatches.length > 0 && (
                <div className="mt-2 space-y-1">
                  {catMatches.map((s) => (
                    <button key={s.id} type="button" onClick={() => { setCategory(s.id); setQ(""); setFocused(false); }}
                      className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-[var(--surface2)]">
                      <span className="text-[var(--accent)]"><SearchIcon size={16} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold text-[var(--text)]">{s.title}</span>
                        <span className="block text-xs text-[var(--muted)]">Category</span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
              {(!live || live.length === 0) && catMatches.length === 0 && (
                <p className="text-sm text-[var(--muted)]">No quick matches — press Search and NexLume will open those words on every site, or ask Freya.</p>
              )}
            </>
          ) : (
            <>
              {recent.length > 0 && (
                <div>
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--faint)]">Recent searches</p>
                    <button type="button" onClick={() => { clearRecentSearches(); setRecent([]); }} className="text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)]">Clear all</button>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {recent.slice(0, 5).map((r) => (
                      <span key={r} className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] py-1 pl-3 pr-1 text-xs text-[var(--muted)]">
                        <button type="button" onClick={() => go(r)} className="hover:text-[var(--text)]">{r}</button>
                        <button type="button" aria-label={`Delete recent search ${r}`} onClick={() => { removeRecentSearch(r); setRecent(getRecentSearches()); }} className="rounded-full p-0.5 hover:text-[var(--text)]"><XIcon size={12} /></button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <div className="mt-4">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--faint)]">Popular categories</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {sections.slice(0, 5).map((s) => (
                    <Link key={s.id} href={`/category/${s.id}`} className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--text)]">
                      {s.title}
                    </Link>
                  ))}
                </div>
              </div>
              <div className="mt-4">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--faint)]">Trending</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {TRENDING_CHIPS.map((tr) => (
                    <Link key={tr.slug} href={`/website/${tr.slug}`} className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--text)]">
                      {tr.label}
                    </Link>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Canonical popular row — every term is its own no-wrap unit,
        * so the line can only break BETWEEN items, never mid-item
        * ("Coding" used to strand alone on line two). */}
      <p className="mt-3 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 text-center text-sm text-[var(--muted)]">
        <span>Popular:</span>
        {["AI", "Gaming", "Design", "Coding"].map((w, i) => (
          <span key={w} className="whitespace-nowrap">{w}{i < 3 ? " ·" : ""}</span>
        ))}
        <span className="whitespace-nowrap">· <Link href="/freya" className="font-semibold text-[var(--lavender)] hover:underline">Meet Freya →</Link></span>
      </p>

      {/* Inline search results panel. */}
      {(searching || results) && (
        <div ref={resultsRef} className="mt-5 scroll-mt-24 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left">
          {searching ? (
            <p className="text-sm text-[var(--muted)]">Searching…</p>
          ) : results && (
            <>
              <h2 className="font-display text-xl font-extrabold text-[var(--text)]">“{results.q}”</h2>
              {results.best.length === 0 && results.openAll.length === 0 ? (
                <p className="mt-3 text-sm text-[var(--muted)]">Nothing matched those words in the hub — try different words, or ask Freya to find it.</p>
              ) : (
                <>
                  {results.best.length > 0 && (
                    <>
                      <p className="mt-4 text-xs font-extrabold uppercase tracking-wider text-[var(--faint)]">Best matches in NexLume</p>
                      <div className="mt-2 grid gap-2 sm:grid-cols-2">
                        {results.best.map((s) => (
                          <div key={s.slug} className="flex items-center gap-3 rounded-xl bg-[var(--bg)] px-3.5 py-2.5">
                            <SiteLogo name={s.name} home={s.home} size="sm" />
                            <span className="min-w-0 flex-1">
                              <Link href={`/website/${s.slug}`} className="block truncate font-bold text-[var(--text)] hover:text-[var(--accent)]">{s.name}</Link>
                              <span className="mt-0.5 flex flex-wrap items-center gap-2 truncate text-xs text-[var(--muted)]">
                                {results.sections.get(s.sectionId) ?? s.sectionId}
                                <span className={`pill ${s.free ? "pill-free" : "pill-paid"}`}>{s.free ? "Free" : "Paid"}</span>
                              </span>
                            </span>
                            <RowStar slug={s.slug} name={s.name} />
                            <a href={s.home} target="_blank" rel="noopener noreferrer" onClick={() => recordClick(s.slug)}
                              className="btn-primary shrink-0 px-3 py-1.5 text-sm">Visit →</a>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                  {results.openAll.length > 0 && (
                    <>
                      <p className="mt-5 text-xs font-extrabold uppercase tracking-wider text-[var(--faint)]">Or open “{results.q}” on every site</p>
                      <div className="mt-2 grid gap-2 sm:grid-cols-2">
                        {results.openAll.map((s) => (
                          <a key={s.slug} href={s.search.split("{q}").join(encodeURIComponent(results.q))} target="_blank" rel="noopener noreferrer"
                            onClick={() => recordClick(s.slug)}
                            className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm hover:border-[var(--accent)]">
                            <span className="min-w-0 flex-1 truncate font-semibold text-[var(--text)]">{s.name}</span>
                            <span className="shrink-0 text-xs text-[var(--muted)]">{results.sections.get(s.sectionId) ?? s.sectionId}</span>
                            <span className="shrink-0 text-[var(--accent)]">→</span>
                          </a>
                        ))}
                      </div>
                    </>
                  )}
                </>
              )}
            </>
          )}
        </div>
      )}
      <style>{`@keyframes particleBurst { from { transform: translate(-50%, -50%) scale(1); opacity: 1; } to { transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(0); opacity: 0; } } .ph-cycle { animation: phCycle 450ms ease; } @keyframes phCycle { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }`}</style>
    </div>
  );
}
