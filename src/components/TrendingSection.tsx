"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLang } from "./LangProvider";
import { SiteLogo, clampWords } from "./SiteLogo";
import { DiceFace, useDiceTumble } from "./DiceFace";
import { DiceIcon, StarIcon, StarFilled, TrendIcon } from "./Icons";
import { getBookmarks, toggleBookmark, recordClick } from "../lib/store";
import type { SiteLite } from "./SiteCard";

export type TrendingEntry = { site: SiteLite; label: string; note: string; sectionTitle: string };

function TrendCardStar({ slug, name }: { slug: string; name: string }) {
  const [saved, setSaved] = useState(() => typeof window === "undefined" ? false : getBookmarks().includes(slug));
  return (
    <button type="button" aria-label={saved ? `Remove ${name} from bookmarks` : `Bookmark ${name}`} aria-pressed={saved}
      onClick={(e) => { e.stopPropagation(); setSaved(toggleBookmark(slug).includes(slug)); }}
      className="ml-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--accent)] hover:bg-[var(--surface2)]">
      {saved ? <StarFilled size={18} /> : <StarIcon size={18} />}
    </button>
  );
}

/** Canonical home Trending: a scrolling marquee (55s linear loop, the 8
 *  cards duplicated once, edge-fade mask, pauses on hover/touch and
 *  off-screen), NOT a grid. Each card opens that site's own trending
 *  page. The section dice rolls only among these trending sites. */
export function TrendingSection({ trending }: { trending: TrendingEntry[] }) {
  const { t } = useLang();
  const trackRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [rolling, setRolling] = useState(false);
  const [pick, setPick] = useState<TrendingEntry | null>(null);
  const [saved, setSaved] = useState(false);
  const prevSlug = useRef<string | null>(null);
  const { face, tumble } = useDiceTumble(720);

  // Pause the marquee while it is off-screen (IntersectionObserver).
  useEffect(() => {
    const el = trackRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setPaused(!e.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  function roll() {
    if (rolling || trending.length === 0) return;
    setRolling(true);
    setPick(null);
    let winner = trending[Math.floor(Math.random() * trending.length)];
    for (let tries = 0; tries < 10 && winner.site.slug === prevSlug.current; tries++) {
      winner = trending[Math.floor(Math.random() * trending.length)];
    }
    const value = 1 + Math.floor(Math.random() * 6);
    tumble(value, undefined, () => {
      prevSlug.current = winner.site.slug;
      setPick(winner);
      setSaved(getBookmarks().includes(winner.site.slug));
      setRolling(false);
    });
  }

  /** Tapping anywhere on a card opens that site's trending page (same
   *  as "Open trending") — the card used to open only via its button.
   *  The star, Details and Open buttons stop the tap so they keep
   *  their own jobs. */
  function openCard(entry: TrendingEntry) {
    recordClick(entry.site.slug);
    window.open(entry.site.fresh || entry.site.home, "_blank", "noopener,noreferrer");
  }
  const card = (entry: TrendingEntry, hidden: boolean) => (
    <article key={entry.site.slug + (hidden ? "-dup" : "")} aria-hidden={hidden || undefined}
      role="button" tabIndex={hidden ? -1 : 0} aria-label={`Open ${entry.label}`}
      onClick={() => openCard(entry)}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openCard(entry); } }}
      className="w-[290px] flex-none cursor-pointer rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:w-[320px]">
      <div className="flex items-start gap-3">
        <SiteLogo name={entry.site.name} home={entry.site.home} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold text-[var(--text)]">{entry.label}</p>
          <p className="truncate text-xs text-[var(--muted)]">{entry.site.name} · {entry.sectionTitle}</p>
        </div>
      </div>
      <p className="mt-2 line-clamp-2 text-sm text-[var(--muted)]">{clampWords(entry.site.desc, 110)}</p>
      <div className="mt-3 flex items-center gap-2">
        <a href={entry.site.fresh || entry.site.home} target="_blank" rel="noopener noreferrer" onClick={(e) => { e.stopPropagation(); recordClick(entry.site.slug); }}
          className="btn-primary px-3 py-1.5 text-sm">Open trending →</a>
        <Link href={`/website/${entry.site.slug}`} onClick={(e) => e.stopPropagation()} className="btn-ghost px-3 py-1.5 text-sm">Details</Link>
        <TrendCardStar slug={entry.site.slug} name={entry.site.name} />
      </div>
    </article>
  );

  return (
    <section id="trending" aria-label={t("trendingNow")}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display flex items-center gap-2 text-2xl font-extrabold text-[var(--text)]">
            <span className="text-[var(--accent)]"><TrendIcon size={22} /></span>{t("trendingNow")}
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">Each card opens that site&apos;s own trending page. Its dice rolls only among these trending sites.</p>
        </div>
        <button type="button" onClick={roll} disabled={rolling} aria-label="Roll in Trending now"
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-sm font-bold text-[var(--text)] hover:border-[var(--accent)] disabled:opacity-50">
          {rolling ? <><DiceFace value={face} size={24} rolling /> Rolling…</> : <><DiceIcon size={19} className="text-[var(--accent)]" /> Roll</>}
        </button>
      </div>

      {pick && !rolling && (
        <div role="button" tabIndex={0} aria-label={`Open ${pick.label}`}
          onClick={() => openCard(pick)}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openCard(pick); } }}
          className="dice-reveal mt-3 flex cursor-pointer items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <SiteLogo name={pick.site.name} home={pick.site.home} />
          <span className="min-w-0 flex-1">
            <Link href={`/website/${pick.site.slug}`} onClick={(e) => e.stopPropagation()} className="block truncate font-bold text-[var(--text)] hover:text-[var(--accent)]">{pick.label}</Link>
            <span className="block truncate text-xs text-[var(--muted)]">{pick.site.name} · {pick.sectionTitle}</span>
          </span>
          <a href={pick.site.fresh || pick.site.home} target="_blank" rel="noopener noreferrer" onClick={(e) => { e.stopPropagation(); recordClick(pick.site.slug); }} className="btn-primary shrink-0 px-3 py-1.5 text-sm">Visit</a>
          <button type="button" onClick={(e) => { e.stopPropagation(); roll(); }} className="btn-ghost shrink-0 px-3 py-1.5 text-sm">Roll again</button>
          <button type="button" aria-label={saved ? `Remove ${pick.site.name} from bookmarks` : `Bookmark ${pick.site.name}`}
            onClick={(e) => { e.stopPropagation(); setSaved(toggleBookmark(pick.site.slug).includes(pick.site.slug)); }}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--accent)] hover:bg-[var(--surface2)]">
            {saved ? <StarFilled size={18} /> : <StarIcon size={18} />}
          </button>
        </div>
      )}

      <div ref={trackRef} className={`marquee mt-4 ${paused ? "anim-paused" : ""}`}>
        <div className="marquee-track flex w-max gap-4 pr-4">
          {trending.map((e) => card(e, false))}
          {trending.map((e) => card(e, true))}
        </div>
      </div>
    </section>
  );
}
