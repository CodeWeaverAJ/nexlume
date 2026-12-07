"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getSnapshot, type ProgressEventDetail, type ProgressSnapshot } from "../lib/progress";
import { FlameIcon } from "./Icons";

/** Compact streak + XP strip for the homepage: flame and streak days,
 *  level with an animated XP bar, sites discovered, and the closest
 *  incomplete collection. Listens for progress events so it updates
 *  the moment a visit is recorded, on this tab or another. The flame
 *  visibly lights/pulses when a new streak day is earned — the strip
 *  used to update its numbers silently. */
export function ProgressStrip() {
  const [snap, setSnap] = useState<ProgressSnapshot | null>(null);
  const [flamePulse, setFlamePulse] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = (e?: Event) => {
      setSnap(getSnapshot());
      const d = (e as CustomEvent<ProgressEventDetail> | undefined)?.detail;
      if (d?.streakDay) {
        setFlamePulse(true);
        clearTimeout(timer);
        timer = setTimeout(() => setFlamePulse(false), 1200);
      }
    };
    refresh();
    window.addEventListener("nexlume:progress", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("nexlume:progress", refresh);
      window.removeEventListener("storage", refresh);
      clearTimeout(timer);
    };
  }, []);

  if (!snap) return null;
  const next = snap.collections.filter((c) => !c.done).sort((a, b) => b.collected / b.total - a.collected / a.total)[0];

  return (
    <section aria-label="Your progress" className="card p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <span className="flex items-center gap-2">
          <span className={`inline-flex text-[#fb923c] ${flamePulse ? "flame-pulse" : ""}`} aria-hidden="true"><FlameIcon size={22} /></span>
          <span className="leading-tight">
            <span className="font-display block text-lg font-extrabold text-[var(--text)]">
              {snap.streak > 0 ? `${snap.streak}-day streak` : "Start your streak"}
            </span>
            <span className="block text-xs text-[var(--muted)]">
              {snap.streak > 0 ? "Visit a site every day to keep it going" : "Visit a site today to light it"}
            </span>
          </span>
        </span>
        <span className="min-w-40 flex-1">
          <span className="flex items-baseline justify-between gap-2 text-xs">
            <span className="font-bold text-[var(--text)]">Level {snap.level} · {snap.levelName}</span>
            <span className="text-[var(--muted)]">
              {snap.nextLevel ? `${snap.xpInto} / ${snap.xpNeeded} XP to Level ${snap.nextLevel.level}` : `${snap.xp} XP · top level`}
            </span>
          </span>
          <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-[var(--bg)]" aria-hidden="true">
            <span className="xp-bar block h-full rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#22d3ee]" style={{ width: `${Math.round(snap.pct * 100)}%` }} />
          </span>
        </span>
        <span className="text-right leading-tight">
          <span className="font-display block text-lg font-extrabold text-[var(--text)]">{snap.discoveredCount} / {snap.totalPublic}</span>
          <span className="block text-xs text-[var(--muted)]">sites discovered</span>
        </span>
      </div>
      {next && (
        <p className="mt-3 border-t border-[var(--border)] pt-3 text-sm text-[var(--muted)]">
          Closest collection: <Link href="/profile" className="font-bold text-[var(--text)] hover:text-[var(--accent)]">{next.title} — {next.collected} of {next.total}</Link>
          {" · "}
          <Link href="/profile" className="text-[var(--accent)] hover:underline">see all collections →</Link>
        </p>
      )}
    </section>
  );
}
