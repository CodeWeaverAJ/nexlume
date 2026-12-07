"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CompassIcon, StarIcon, StarFilled } from "./Icons";
import { SiteLogo } from "./SiteLogo";
import { getBookmarks, isAdultUnlocked, toggleBookmark, recordClick } from "../lib/store";
import type { SiteLite } from "./SiteCard";

type DayPick = { site: SiteLite; sectionTitle: string; dayNumber: number; poolSize: number; date: string; label: "Yesterday" | "Today" | "Tomorrow" };

function fmtDay(iso: string): string {
  return new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}
function fmtFull(iso: string): string {
  return new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}
function shiftISO(iso: string, days: number): string {
  return new Date(new Date(iso + "T00:00:00Z").getTime() + days * 86400000).toISOString().slice(0, 10);
}

/** Canonical Daily Discovery — a homepage section, not a page: three
 *  panels (Yesterday / Today / Tomorrow) from the same fixed daily
 *  order, with a sticky visual card that always shows the day whose
 *  panel crosses the middle of the screen. Navigation is scrolling
 *  only — no prev/next buttons, no separate Daily page. */
export function DailyDiscovery() {
  const today = new Date().toISOString().slice(0, 10);
  const [freeOnly, setFreeOnly] = useState(false);
  const [days, setDays] = useState<DayPick[] | null>(null);
  const [active, setActive] = useState(1); // Today
  const panelRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const dates = [shiftISO(today, -1), today, shiftISO(today, 1)];
    const labels: DayPick["label"][] = ["Yesterday", "Today", "Tomorrow"];
    Promise.all(dates.map((d) =>
      fetch(`/api/catalog?daily=${d}&adultUnlocked=${isAdultUnlocked() ? 1 : 0}${freeOnly ? "&free=1" : ""}`)
        .then((r) => r.json())
        .then((j) => ({ site: j.site as SiteLite, sectionTitle: (j.sectionTitle as string) ?? "", dayNumber: j.dayNumber as number, poolSize: j.poolSize as number, date: d, label: labels[dates.indexOf(d)] } as DayPick)),
    )).then(setDays).catch(() => {});
  }, [today, freeOnly]);

  // The sticky card follows the panel crossing the middle of the screen.
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            const idx = Number((e.target as HTMLElement).dataset.idx);
            if (!Number.isNaN(idx)) setActive(idx);
          }
        }
      },
      { rootMargin: "-38% 0px -38% 0px" },
    );
    for (const el of panelRefs.current) if (el) io.observe(el);
    return () => io.disconnect();
  }, [days]);

  const todayPick = days?.[1];
  return (
    <section id="daily-discovery" aria-label="Daily Discovery">
      <div className="mb-1 flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-display flex items-center gap-2 text-2xl font-extrabold text-[var(--text)]">
          <span className="text-[var(--accent)]"><CompassIcon size={22} /></span>Daily Discovery
        </h2>
        <button type="button" onClick={() => setFreeOnly((v) => !v)} aria-pressed={freeOnly}
          className={`rounded-full px-3 py-1.5 text-sm font-bold ${freeOnly ? "bg-[var(--accent)] text-white" : "border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]"}`}>
          Free only
        </button>
      </div>
      <p className="mb-5 text-sm text-[var(--muted)]">
        {fmtFull(today)} · {todayPick ? `day ${todayPick.dayNumber} of ${todayPick.poolSize}` : "…"} · one new site every day, no repeats until the {freeOnly ? "whole free catalog" : "whole catalog"} has had its turn.
      </p>

      {days === null ? (
        <p className="text-sm text-[var(--muted)]">Loading today&apos;s pick…</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
          {/* Panels */}
          <div className="space-y-4">
            {days.map((d, i) => (
              <DayPanel key={d.date} day={d} index={i} active={active === i}
                refCb={(el) => { panelRefs.current[i] = el; }} />
            ))}
          </div>
          {/* Sticky visual card: compact bar on phones, vertical card on desktop.
            * Tapping anywhere on it opens the site (same as Visit) — via a
            * real stretched overlay anchor (see SiteCard), not a script
            * navigation. The Visit button sits above the overlay. */}
          <div className="sticky top-[68px] z-10 lg:top-24 lg:self-start">
            {/* Frosted glass + rotating gradient border: the Daily
              * panel is a charged hero-level panel, not a plain card. */}
            <div key={days[active].date} aria-label={`Open ${days[active].site.name}`}
              className="daily-settle card glass glow-border relative flex cursor-pointer items-center gap-3 p-4 lg:flex-col lg:items-center lg:p-6 lg:text-center">
              <a href={days[active].site.home} target="_blank" rel="noopener noreferrer" aria-label={`Open ${days[active].site.name}`}
                onClick={() => recordClick(days[active].site.slug)}
                className="absolute inset-0 z-0" />
              <SiteLogo name={days[active].site.name} home={days[active].site.home} size="xl" />
              <div className="min-w-0 flex-1 lg:flex-none">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">{days[active].label} · {fmtDay(days[active].date)}</p>
                <p className="font-display truncate text-lg font-extrabold text-[var(--text)] lg:text-2xl lg:whitespace-normal">{days[active].site.name}</p>
                <p className="hidden text-sm text-[var(--muted)] lg:block">day {days[active].dayNumber} of {days[active].poolSize}</p>
              </div>
              <a href={days[active].site.home} target="_blank" rel="noopener noreferrer" onClick={(e) => { e.stopPropagation(); recordClick(days[active].site.slug); }}
                className="btn-primary relative z-10 hidden shrink-0 px-4 py-2 text-sm lg:inline-flex">Visit →</a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function DayPanel({ day, index, active, refCb }: { day: DayPick; index: number; active: boolean; refCb: (el: HTMLElement | null) => void }) {
  // Starts unsaved — the same as the server renders — and the saved
  // state loads after mount (same hydration rule as SiteCard's star).
  const [saved, setSaved] = useState(false);
  useEffect(() => { setSaved(getBookmarks().includes(day.site.slug)); }, [day.site.slug]);
  // Tapping anywhere on the panel opens the site (same as Visit) —
  // via a real stretched overlay anchor (see SiteCard). Star, Details
  // and Bookmark sit above the overlay so they keep their own jobs.
  return (
    <article ref={refCb} data-idx={index} aria-label={`Open ${day.site.name}`}
      className={`relative cursor-pointer rounded-2xl border bg-[var(--surface)] p-5 lg:min-h-[36vh] ${active ? "border-[var(--accent)]" : "border-[var(--border)] opacity-50 scale-[0.995]"}`}>
      <a href={day.site.home} target="_blank" rel="noopener noreferrer" aria-label={`Open ${day.site.name}`}
        onClick={() => recordClick(day.site.slug)}
        className="absolute inset-0 z-0" />
      <div className="relative z-10 flex items-start justify-between gap-3">
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${day.label === "Today" ? "bg-[var(--accent)] text-white" : "bg-[var(--surface2)] text-[var(--muted)]"}`}>
          {day.label}
        </span>
        <button type="button" aria-label={saved ? `Remove ${day.site.name} from bookmarks` : `Bookmark ${day.site.name}`}
          onClick={(e) => { e.stopPropagation(); setSaved(toggleBookmark(day.site.slug).includes(day.site.slug)); }}
          className="text-[var(--accent)] hover:text-[var(--accent-hover)]">
          {saved ? <StarFilled size={22} /> : <StarIcon size={22} />}
        </button>
      </div>
      <p className="mt-3 text-sm text-[var(--muted)]">{fmtDay(day.date)} · day {day.dayNumber} of {day.poolSize}</p>
      <div className="mt-3 flex items-center gap-4">
        <SiteLogo name={day.site.name} home={day.site.home} size="xl" />
        <h3 className="font-display min-w-0 text-2xl font-extrabold text-[var(--text)]">{day.site.name}</h3>
      </div>
      <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-[var(--muted)]">
        {day.sectionTitle}
        <span className={`pill ${day.site.free ? "pill-free" : "pill-paid"}`}>{day.site.free ? "Free" : "Paid"}</span>
        {day.site.sectionId === "adult" && <span className="rounded-md bg-[#dc2626] px-1.5 py-0.5 text-xs font-black text-white">18+</span>}
      </p>
      {/* The original's hand-written two-sentence DAILY_WHY note when one
          exists for this site, falling back to the catalog description. */}
      <p className="mt-2 text-[var(--muted)]">{day.site.dailyWhy ?? day.site.desc}</p>
      <div className="relative z-10 mt-4 flex flex-wrap gap-2">
        <a href={day.site.home} target="_blank" rel="noopener noreferrer" onClick={(e) => { e.stopPropagation(); recordClick(day.site.slug); }}
          className="btn-primary min-h-12 whitespace-nowrap px-6">Visit {day.site.name} →</a>
        <Link href={`/website/${day.site.slug}`} onClick={(e) => e.stopPropagation()} className="btn-ghost min-h-12 px-4">Details</Link>
        <button type="button" onClick={(e) => { e.stopPropagation(); setSaved(toggleBookmark(day.site.slug).includes(day.site.slug)); }}
          className="btn-ghost min-h-12 px-4">{saved ? "Bookmarked" : "Bookmark"}</button>
      </div>
    </article>
  );
}
