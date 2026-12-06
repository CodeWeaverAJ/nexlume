"use client";
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLang } from "./LangProvider";
import { getBookmarks, toggleBookmark, recordClick } from "../lib/store";
import { StarIcon, StarFilled, ExternalIcon, SearchIcon } from "./Icons";
import { SiteCard, type SiteLite } from "./SiteCard";
import { SiteLogo } from "./SiteLogo";

/** Canonical site detail: back link to the section, main card with a
 *  64px tile, 24/30px title, section link + Free/Paid (+ red 18+ chip),
 *  the bookmark button on its OWN row, cyan badge chip, description,
 *  tag pills, and Visit / New on / Search-on-site actions. Below:
 *  "Similar websites" — up to 6 from the same section. */
export function SiteDetailBody({ site, related, sectionTitle }: { site: SiteLite; related: SiteLite[]; sectionTitle: string }) {
  const { t } = useLang();
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  const [saved, setSaved] = useState(() => typeof window === "undefined" ? false : getBookmarks().includes(site.slug));
  const hasNew = site.fresh && site.fresh !== site.home;
  const searchUrl = site.search ? site.search.split("{q}").join(encodeURIComponent(q)) : "";

  return (
    <div className="space-y-8 pt-6">
      <Link href={`/category/${site.sectionId}`} className="text-sm text-[var(--muted)] hover:text-[var(--text)]">← {sectionTitle}</Link>
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_1px_2px_rgb(4_2_12/0.5),0_10px_28px_-14px_rgb(4_2_12/0.75)] sm:p-6">
        <div className="flex items-start gap-4">
          <SiteLogo name={site.name} home={site.home} size="2xl" />
          <div className="min-w-0 flex-1">
            <h1 className="font-display break-words text-2xl font-black text-[var(--text)] sm:text-3xl">{site.name}</h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              <Link href={`/category/${site.sectionId}`} className="font-semibold text-[var(--accent)] underline">{sectionTitle}</Link>
              {" · "}{site.free ? "Free" : "Paid / store"}
              {site.sectionId === "adult" && (
                <span className="ml-2 rounded-md bg-[#dc2626] px-1.5 py-0.5 text-xs font-black text-white">18+</span>
              )}
            </p>
          </div>
        </div>

        <div className="mt-4">
          <button type="button" onClick={() => setSaved(toggleBookmark(site.slug).includes(site.slug))} aria-pressed={saved}
            className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold ${saved ? "border-[var(--lavender)] text-[var(--lavender)]" : "border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]"}`}>
            {saved ? <StarFilled size={16} /> : <StarIcon size={16} />} {saved ? "Bookmarked" : "Bookmark"}
          </button>
        </div>

        {site.badgeText && (
          <p className="mt-3"><span className="rounded-md bg-[var(--cyan)] px-2 py-0.5 text-xs font-bold text-black">{site.badgeText}</span></p>
        )}
        <p className="mt-3 max-w-2xl leading-relaxed text-[var(--muted)]">{site.desc}</p>
        {site.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {site.tags.map((tag) => (
              <span key={tag} className="rounded-full bg-[var(--surface2)] px-2.5 py-1 text-xs font-bold text-[var(--muted)]">{tag}</span>
            ))}
          </div>
        )}
        <div className="mt-5 flex flex-wrap gap-2">
          <a href={site.home} target="_blank" rel="noopener noreferrer" onClick={() => recordClick(site.slug)}
            className="btn-primary min-h-12 px-6 font-extrabold">Visit {site.name} →</a>
          {hasNew && (
            <a href={site.fresh} target="_blank" rel="noopener noreferrer" onClick={() => recordClick(site.slug)}
              className="btn-ghost inline-flex min-h-12 items-center gap-2 px-4">
              <span className="h-2 w-2 rounded-full bg-[var(--cyan)]" aria-hidden="true" /> New on {site.name}
            </a>
          )}
          {q.trim() && searchUrl && (
            <a href={searchUrl} target="_blank" rel="noopener noreferrer" onClick={() => recordClick(site.slug)}
              className="btn-ghost inline-flex min-h-12 items-center gap-2 px-4">
              <SearchIcon size={15} /> Search “{q}” on {site.name}
            </a>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section>
          <h2 className="font-display mt-10 text-2xl font-extrabold text-[var(--text)]">Similar websites</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">More from {sectionTitle}.</p>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((s) => <SiteCard key={s.slug} site={s} />)}
          </div>
        </section>
      )}
    </div>
  );
}
