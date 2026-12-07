"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLang } from "./LangProvider";
import { getBookmarks, toggleBookmark, recordClick } from "../lib/store";
import { StarIcon, StarFilled, ExternalIcon } from "./Icons";
import { SiteLogo, clampWords } from "./SiteLogo";
import { Reveal } from "./Reveal";
import { getRepoStars, formatStars } from "../lib/repoStars";

export type SiteLite = {
  slug: string; name: string; home: string; fresh: string; search: string;
  desc: string; dailyWhy?: string; tags: string[]; free: boolean; badge: string; badgeText: string;
  init: string; sectionId: string; github?: string; stars?: number;
};

/** Live star count for a Free Repos card: starts at the stored fallback
 *  (a real count), then swaps in the live GitHub number when it arrives. */
function RepoStars({ repo, fallback }: { repo: string; fallback: number }) {
  const [stars, setStars] = useState(fallback);
  useEffect(() => {
    let live = true;
    getRepoStars(repo, fallback).then((s) => { if (live) setStars(s); });
    return () => { live = false; };
  }, [repo, fallback]);
  return (
    <span className="pill pill-free" title={`${stars.toLocaleString("en-IN")} stars on GitHub`}>
      ★ {formatStars(stars)}
    </span>
  );
}

/** Canonical site card: 44px tile, name (text-lg extrabold, links to the
 *  Details page), top-right star (40px), cyan badge chip and/or "Paid /
 *  store" outline chip, description, tag pills, and Visit → / Details /
 *  New (cyan dot, when the site has a separate fresh/new URL) buttons.
 *  Featured cards add the original's 3D tilt (perspective 900px, ±7deg
 *  toward the cursor) via the `tilt` prop. */
export function SiteCard({ site, tilt = false }: { site: SiteLite; tilt?: boolean }) {
  const { t } = useLang();
  // Starts unsaved — the same as the server renders — and the saved
  // state loads after mount. Reading the bookmarks during the first
  // render made the server (outline star) and the client (filled star)
  // disagree for every returning visitor with this site saved, which
  // React logs as a hydration error.
  const [saved, setSaved] = useState(false);
  useEffect(() => { setSaved(getBookmarks().includes(site.slug)); }, [site.slug]);
  const cardRef = useRef<HTMLElement>(null);
  const [tiltStyle, setTiltStyle] = useState<React.CSSProperties>({});

  function onMove(e: React.MouseEvent) {
    if (!tilt || !cardRef.current || typeof window === "undefined" || !window.matchMedia("(pointer: fine)").matches) return;
    const r = cardRef.current.getBoundingClientRect();
    const rx = ((e.clientY - r.top) / r.height - 0.5) * -14;
    const ry = ((e.clientX - r.left) / r.width - 0.5) * 14;
    setTiltStyle({ transform: `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)` });
  }

  const hasNew = site.fresh && site.fresh !== site.home;
  // VISIT-ONLY (7 Dec 2026, AJ): tapping anywhere on the card used to
  // open the site, so even a slight touch opened it by accident. Now
  // the card body opens NOTHING — the site opens only from the Visit
  // button (or the New button). The hero slideshow is the one exception
  // (see HeroShowcase) — AJ explicitly kept tap-anywhere there. The
  // name still links to Details, the star still bookmarks, and the card
  // keeps its press feedback (active scale) without navigating.
  return (
    <article ref={cardRef} onMouseMove={onMove} onMouseLeave={() => setTiltStyle({})}
      aria-label={site.name}
      className="card card-hover group relative flex h-full flex-col gap-2 p-4 active:scale-[0.99]" style={tiltStyle}>
      <div className="relative z-10 flex items-start justify-between gap-2">
        <Link href={`/website/${site.slug}`} onClick={(e) => e.stopPropagation()} className="flex min-w-0 items-center gap-3">
          <SiteLogo name={site.name} home={site.home} />
          <span className="min-w-0">
            <span className="font-display block truncate text-lg font-extrabold leading-tight text-[var(--text)] group-hover:text-[var(--accent)]">{site.name}</span>
            <span className="mt-1 flex flex-wrap gap-1.5">
              <span className={`pill ${site.free ? "pill-free" : "pill-paid"}`}>{site.free ? t("free") : t("paid")}</span>
              {site.github && site.stars !== undefined && <RepoStars repo={site.github} fallback={site.stars} />}
            </span>
          </span>
        </Link>
        <button
          type="button"
          aria-label={saved ? `Remove ${site.name} from bookmarks` : `Bookmark ${site.name}`}
          aria-pressed={saved}
          onClick={(e) => { e.stopPropagation(); setSaved(toggleBookmark(site.slug).includes(site.slug)); }}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--accent)] hover:bg-[var(--surface2)]"
        >
          {saved ? <StarFilled size={18} /> : <StarIcon size={18} />}
        </button>
      </div>
      {(site.badgeText || !site.free) && (
        <div className="flex flex-wrap gap-1.5">
          {site.badgeText && (
            <span className="pill pill-free">{site.badgeText}</span>
          )}
          {!site.free && (
            <span className="rounded-md border border-[var(--border)] px-2 py-0.5 text-xs font-bold text-[var(--muted)]">Paid / store</span>
          )}
        </div>
      )}
      <p className="break-words text-sm leading-snug text-[var(--muted)]">{clampWords(site.desc, 110)}</p>
      {site.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {site.tags.slice(0, 3).map((tag) => (
            <span key={tag} className="rounded-full bg-[var(--surface2)] px-2.5 py-1 text-xs font-bold text-[var(--muted)]">{tag}</span>
          ))}
        </div>
      )}
      <div className="relative z-10 mt-auto flex flex-wrap items-center gap-2 pt-1">
        <a href={site.home} target="_blank" rel="noopener noreferrer" onClick={(e) => { e.stopPropagation(); recordClick(site.slug); }}
          className="btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-sm">
          {t("visit")} →
        </a>
        <Link href={`/website/${site.slug}`} onClick={(e) => e.stopPropagation()} className="btn-ghost px-3 py-1.5 text-sm">Details</Link>
        {hasNew && (
          <a href={site.fresh} target="_blank" rel="noopener noreferrer" onClick={(e) => { e.stopPropagation(); recordClick(site.slug); }}
            className="btn-ghost inline-flex items-center gap-1.5 px-3 py-1.5 text-sm">
            <span className="h-2 w-2 rounded-full bg-[var(--cyan)]" aria-hidden="true" /> New
          </a>
        )}
      </div>
    </article>
  );
}

export function SiteGrid({ sites, tilt = false, reveal = false }: { sites: SiteLite[]; tilt?: boolean; reveal?: boolean }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {sites.map((s, i) => reveal ? (
        <Reveal key={s.slug} delay={(i % 3) * 60} className="h-full">
          <SiteCard site={s} tilt={tilt} />
        </Reveal>
      ) : (
        <SiteCard key={s.slug} site={s} tilt={tilt} />
      ))}
    </div>
  );
}
