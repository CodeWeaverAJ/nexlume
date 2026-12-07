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
  // Touch pause: a tap must land on a link that is NOT moving. The
  // marquee slides continuously, and Chrome drops a link navigation
  // when the link moves under the finger between touchstart and
  // touchend (click fires, no new tab — proven 7 Dec 2026: trending
  // taps failed with the marquee running, worked with it stopped).
  // The CSS :hover/:active pause applies too late, so touchstart
  // freezes the track SYNCHRONOUSLY via the ref (style write takes
  // effect before the next frame, well before touchend); touchend
  // resumes after a beat so the tap never restarts the scroll under
  // the finger. The IntersectionObserver pause is separate and
  // untouched.
  const [touchPaused, setTouchPaused] = useState(false);
  const pauseTrack = () => {
    trackRef.current?.style.setProperty("animation-play-state", "paused");
    setTouchPaused(true);
  };
  const resumeTrack = () => {
    window.setTimeout(() => {
      trackRef.current?.style.setProperty("animation-play-state", "");
      setTouchPaused(false);
    }, 1200);
  };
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
   *  as "Open trending"). The tap hits a REAL stretched overlay anchor
   *  (see SiteCard) — no script-initiated navigation a mobile browser
   *  can downgrade to the current tab. The star, Details and Open
   *  buttons sit above the overlay (relative z-10) so they keep
   *  their own jobs. */
  const card = (entry: TrendingEntry, hidden: boolean) => (
    <article key={entry.site.slug + (hidden ? "-dup" : "")} aria-hidden={hidden || undefined}
      aria-label={`Open ${entry.label}`}
      className="relative w-[290px] flex-none cursor-pointer rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:w-[320px]">
      <a href={entry.site.fresh || entry.site.home} target="_blank" rel="noopener noreferrer" aria-label={`Open ${entry.label}`}
        onClick={() => recordClick(entry.site.slug)}
        className="absolute inset-0 z-0" />
      <div className="flex items-start gap-3">
        <SiteLogo name={entry.site.name} home={entry.site.home} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold text-[var(--text)]">{entry.label}</p>
          <p className="truncate text-xs text-[var(--muted)]">{entry.site.name} · {entry.sectionTitle}</p>
        </div>
      </div>
      <p className="mt-2 line-clamp-2 text-sm text-[var(--muted)]">{clampWords(entry.site.desc, 110)}</p>
      <div className="relative z-10 mt-3 flex items-center gap-2">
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
        <div aria-label={`Open ${pick.label}`}
          className="dice-reveal relative mt-3 flex cursor-pointer items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <a href={pick.site.fresh || pick.site.home} target="_blank" rel="noopener noreferrer" aria-label={`Open ${pick.label}`}
            onClick={() => recordClick(pick.site.slug)}
            className="absolute inset-0 z-0" />
          <SiteLogo name={pick.site.name} home={pick.site.home} />
          <span className="relative z-10 min-w-0 flex-1">
            <Link href={`/website/${pick.site.slug}`} onClick={(e) => e.stopPropagation()} className="block truncate font-bold text-[var(--text)] hover:text-[var(--accent)]">{pick.label}</Link>
            <span className="block truncate text-xs text-[var(--muted)]">{pick.site.name} · {pick.sectionTitle}</span>
          </span>
          <a href={pick.site.fresh || pick.site.home} target="_blank" rel="noopener noreferrer" onClick={(e) => { e.stopPropagation(); recordClick(pick.site.slug); }} className="btn-primary relative z-10 shrink-0 px-3 py-1.5 text-sm">Visit</a>
          <button type="button" onClick={(e) => { e.stopPropagation(); roll(); }} className="btn-ghost relative z-10 shrink-0 px-3 py-1.5 text-sm">Roll again</button>
          <button type="button" aria-label={saved ? `Remove ${pick.site.name} from bookmarks` : `Bookmark ${pick.site.name}`}
            onClick={(e) => { e.stopPropagation(); setSaved(toggleBookmark(pick.site.slug).includes(pick.site.slug)); }}
            className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--accent)] hover:bg-[var(--surface2)]">
            {saved ? <StarFilled size={18} /> : <StarIcon size={18} />}
          </button>
        </div>
      )}

      <div className={`marquee mt-4 ${paused || touchPaused ? "anim-paused" : ""}`}
        onTouchStart={pauseTrack} onTouchEnd={resumeTrack} onTouchCancel={resumeTrack}>
        <div ref={trackRef} className="marquee-track flex w-max gap-4 pr-4">
          {trending.map((e) => card(e, false))}
          {trending.map((e) => card(e, true))}
        </div>
      </div>
    </section>
  );
}
