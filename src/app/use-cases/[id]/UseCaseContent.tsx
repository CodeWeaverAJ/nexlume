"use client";
import { useState } from "react";
import Link from "next/link";
import { SiteCard, type SiteLite } from "../../../components/SiteCard";
import { SparkleIcon } from "../../../components/Icons";
import { getBookmarks } from "../../../lib/store";

/** Single use-case guide: each entry is a cyan sparkle + "Why it's
 *  here:" + the note above its normal site card, with a Free only /
 *  Bookmarked only FilterBar. */
export function UseCaseContent({ title, blurb, icon, entries, total }: {
  title: string; blurb: string; icon: React.ReactNode;
  entries: { site: SiteLite; why: string }[]; total: number;
}) {
  const [freeOnly, setFreeOnly] = useState(false);
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [bookmarks] = useState(() => (typeof window === "undefined" ? [] : getBookmarks()));
  const filterOn = freeOnly || bookmarkedOnly;
  const shown = entries.filter(({ site }) => (!freeOnly || site.free) && (!bookmarkedOnly || bookmarks.includes(site.slug)));
  const bookmarkedCount = entries.filter(({ site }) => bookmarks.includes(site.slug)).length;

  return (
    <div className="space-y-6 pt-6">
      <Link href="/use-cases" className="text-sm text-[var(--muted)] hover:text-[var(--text)]">← Use cases</Link>
      <div className="flex items-start gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
          {icon}
        </span>
        <div>
          <h1 className="font-display text-3xl font-black text-[var(--text)]">{title}</h1>
          <p className="mt-1 max-w-2xl text-[var(--muted)]">{blurb}</p>
          <p className="mt-1 text-sm font-bold text-[var(--faint)]">
            {filterOn ? `Showing ${shown.length} of ${total} sites` : `${total} sites in this guide`}
          </p>
        </div>
      </div>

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
        <p className="mt-2 text-sm text-[var(--muted)]">
          {`Showing ${shown.length} of ${total} sites`}
          {freeOnly ? " · Free only" : ""}{bookmarkedOnly ? " · Bookmarked only" : ""}
          {shown.length === total ? " — every site here already matches, so the list looks the same" : ""}
        </p>
      </div>

      {shown.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">No sites in this guide match the current filters — clear the filters above to see them all.</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map(({ site, why }) => (
            <div key={site.slug}>
              <p className="mb-2 flex items-start gap-1.5 text-sm text-[var(--muted)]">
                <span className="mt-0.5 shrink-0 text-[var(--cyan)]"><SparkleIcon size={15} /></span>
                <span><b className="text-[var(--text)]">Why it&apos;s here:</b> {why}</span>
              </p>
              <SiteCard site={site} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
