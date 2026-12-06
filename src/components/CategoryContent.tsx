"use client";
import { useState } from "react";
import Link from "next/link";
import { SiteGrid, type SiteLite } from "./SiteCard";
import { DiceIcon } from "./Icons";
import { getBookmarks } from "../lib/store";

export type CategoryGroup = { title: string; blurb?: string; sites: SiteLite[]; emptyNote?: string };

/** Canonical category page: back link, 56px icon tile + h1 (30px
 *  font-black) + blurb + count line, "Roll in {title}" link, then a
 *  FilterBar (Free only / Bookmarked only with count / Clear filters)
 *  with a live "Showing {x} of {y} sites" line, then the groups (or a
 *  flat grid). No sort control anywhere — order is catalog order. */
export function CategoryContent({
  title, blurb, icon, rollHref, rollLabel, total, sites, groups,
}: {
  title: string; blurb: string; icon: React.ReactNode; rollHref: string; rollLabel: string;
  total: number; sites: SiteLite[]; groups?: CategoryGroup[];
}) {
  const [freeOnly, setFreeOnly] = useState(false);
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [bookmarks] = useState(() => (typeof window === "undefined" ? [] : getBookmarks()));

  const bookmarkedCount = bookmarks.filter((slug) => sites.some((x) => x.slug === slug)).length;
  const filterFn = (s: SiteLite) => (!freeOnly || s.free) && (!bookmarkedOnly || bookmarks.includes(s.slug));
  const shownSites = sites.filter(filterFn);
  const shownGroups = groups?.map((g) => ({ ...g, sites: g.sites.filter(filterFn) }));
  const filterOn = freeOnly || bookmarkedOnly;

  const countLine = filterOn
    ? `Showing ${shownSites.length} of ${total} sites`
    : `${total} sites in this category`;
  const liveLine = `Showing ${shownSites.length} of ${total} sites`
    + (freeOnly ? " · Free only" : "")
    + (bookmarkedOnly ? " · Bookmarked only" : "")
    + (shownSites.length === total ? " — every site here already matches, so the list looks the same" : "");

  return (
    <div className="space-y-6 pt-6">
      <Link href="/" className="text-sm text-[var(--muted)] hover:text-[var(--text)]">← Home</Link>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-start gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
            {icon}
          </span>
          <div>
            <h1 className="font-display text-3xl font-black text-[var(--text)]">{title}</h1>
            <p className="mt-1 max-w-2xl text-[var(--muted)]">{blurb}</p>
            <p className="mt-1 text-sm font-bold text-[var(--faint)]">{countLine}</p>
          </div>
        </div>
        <Link href={rollHref} className="btn-ghost px-4 py-2 text-sm">
          <DiceIcon size={15} /> {rollLabel}
        </Link>
      </div>

      {/* FilterBar */}
      <div>
        <p className="mb-2 text-sm font-bold text-[var(--text)]">Filters</p>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setFreeOnly((v) => !v)} aria-pressed={freeOnly}
            className={`rounded-full px-3 py-1.5 text-sm font-bold ${freeOnly ? "bg-[var(--accent)] text-white" : "border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]"}`}>
            Free only
          </button>
          <button type="button" onClick={() => setBookmarkedOnly((v) => !v)} aria-pressed={bookmarkedOnly}
            className={`rounded-full px-3 py-1.5 text-sm font-bold ${bookmarkedOnly ? "bg-[var(--accent)] text-white" : "border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]"}`}>
            Bookmarked only{bookmarkedCount > 0 ? ` (${bookmarkedCount})` : ""}
          </button>
          {filterOn && (
            <button type="button" onClick={() => { setFreeOnly(false); setBookmarkedOnly(false); }}
              className="rounded-full px-3 py-1.5 text-sm font-bold text-[var(--accent)] hover:underline">
              Clear filters
            </button>
          )}
        </div>
        <p className="mt-2 text-sm text-[var(--muted)]">{liveLine}</p>
      </div>

      {shownSites.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">No sites match the current filters here — clear the filters above to see everything in {title}.</p>
      ) : shownGroups ? (
        <div className="space-y-10">
          {shownGroups.map((g) => (
            <section key={g.title}>
              <h2 className="mb-1 text-xl font-bold text-[var(--text)]">{g.title}</h2>
              {g.blurb && <p className="mb-4 text-sm text-[var(--muted)]">{g.blurb}</p>}
              {g.sites.length > 0 ? (
                <SiteGrid sites={g.sites} />
              ) : (
                <p className="text-sm text-[var(--muted)]">{g.emptyNote ?? "No sites in this group match the current filters."}</p>
              )}
            </section>
          ))}
        </div>
      ) : (
        <SiteGrid sites={shownSites} />
      )}
    </div>
  );
}
