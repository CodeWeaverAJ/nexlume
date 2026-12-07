"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { dailySite, featuredSites, trendingSites, todayISO, sectionById } from "../lib/catalog";
import { recordClick, isAdultUnlocked } from "../lib/store";
import { SiteLogo } from "./SiteLogo";

/** Hero slideshow: one highlight at a time — today's Daily pick, a
 *  Trending pick, a Featured pick — crossfading slowly (6s each) under
 *  the search box. Calm by design: slow opacity fade only, no slide,
 *  no bounce. Pauses on hover/touch and when the tab is hidden; the
 *  dots jump straight to a slide. Fixed height, so the page never
 *  jumps when slides change. Respects prefers-reduced-motion (no
 *  auto-advance; the first slide simply stays). */
export function HeroShowcase() {
  const [items] = useState(() => {
    const daily = dailySite(todayISO(), false).site;
    const trend = trendingSites(false)[0]?.site;
    const feat = featuredSites(false)[0];
    const list = [
      { label: "Today's pick", site: daily },
      trend ? { label: "Trending", site: trend } : null,
      feat ? { label: "Featured", site: feat } : null,
    ].filter((s): s is { label: string; site: typeof daily } => Boolean(s?.site));
    return list;
  });
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  // Swipe: a horizontal flick changes slides (touch only — the dots
  // and the auto-advance are the other two ways).
  const touchX = useRef<number | null>(null);

  /** Tapping anywhere on a slide opens that site (same as Visit) —
   *  the card used to open only via its Visit button. */
  function openSlide(s: { site: (typeof items)[number]["site"] }) {
    recordClick(s.site.slug);
    window.open(s.site.home, "_blank", "noopener,noreferrer");
  }

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (paused || reduced || items.length < 2) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % items.length), 6000);
    return () => clearInterval(id);
  }, [paused, reduced, items.length]);

  if (items.length === 0) return null;
  const current = items[index % items.length];
  const sectionTitle = sectionById.get(current.site.sectionId)?.title ?? current.site.sectionId;

  return (
    <div
      className="relative mx-auto mt-6 w-full max-w-xl text-left"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => { touchX.current = e.touches[0]?.clientX ?? null; setPaused(true); }}
      onTouchEnd={(e) => {
        const start = touchX.current;
        touchX.current = null;
        if (start !== null) {
          const dx = (e.changedTouches[0]?.clientX ?? start) - start;
          if (dx < -40) setIndex((i) => (i + 1) % items.length);
          else if (dx > 40) setIndex((i) => (i - 1 + items.length) % items.length);
        }
        setTimeout(() => setPaused(false), 4000);
      }}
    >
      <div className="relative h-[132px] sm:h-[124px]" aria-live="off">
        {items.map((s, i) => (
          <div
            key={s.site.slug + s.label}
            aria-hidden={i !== index}
            role="button"
            tabIndex={i === index ? 0 : -1}
            aria-label={`Open ${s.site.name}`}
            onClick={() => { if (i === index) openSlide(s); }}
            onKeyDown={(e) => { if (i === index && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openSlide(s); } }}
            className={`hero-slide absolute inset-0 cursor-pointer rounded-2xl border border-[var(--border)] bg-[var(--surface)]/80 p-4 ${i === index ? "opacity-100" : "pointer-events-none opacity-0"}`}
          >
            <div className="flex items-start gap-3">
              <SiteLogo name={s.site.name} home={s.site.home} size="lg" />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--accent)]">{s.label} · {sectionTitle}</p>
                <p className="font-display mt-0.5 truncate text-lg font-extrabold leading-tight text-[var(--text)]">{s.site.name}</p>
                <p className="mt-0.5 line-clamp-2 text-sm leading-snug text-[var(--muted)]">{s.site.desc}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
      {/* Dots + actions all on the left: the floating Freya button
        * lives bottom-right, so nothing interactive sits under it. */}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5" role="tablist" aria-label="Highlights">
          {items.map((s, i) => (
            <button
              key={s.label}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Show ${s.label}: ${s.site.name}`}
              onClick={() => setIndex(i)}
              className={`h-1.5 rounded-full transition-all duration-200 ${i === index ? "w-6 bg-[var(--accent)]" : "w-1.5 bg-[var(--border)] hover:bg-[var(--muted)]"}`}
            />
          ))}
        </div>
        <div className="flex gap-2">
          {/* These sit outside the slide (dots row), but stopPropagation
            * keeps them independent anyway — the slide's own tap opens
            * the site, Details goes to the details page, Visit opens it. */}
          <Link href={`/website/${current.site.slug}`} onClick={(e) => e.stopPropagation()} className="btn-ghost px-3 py-1.5 text-xs">Details</Link>
          <a href={current.site.home} target="_blank" rel="noopener noreferrer" onClick={(e) => { e.stopPropagation(); recordClick(current.site.slug); }}
            className="btn-primary px-3 py-1.5 text-xs">Visit →</a>
        </div>
      </div>
    </div>
  );
}
