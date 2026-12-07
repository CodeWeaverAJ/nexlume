"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getSnapshot, type ProgressEventDetail, type ProgressSnapshot } from "../lib/progress";
import { recordClick } from "../lib/store";
import { FlameIcon, TrophyIcon } from "./Icons";

/** Full progress view for /profile: streak, XP + level, and every
 *  collection with its progress bar and the sites still missing
 *  (tapping a missing site opens it, and counts as a discovery).
 *  The flame pulses when a new streak day is earned (same as the
 *  homepage strip). */
export function ProgressPanel() {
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

  return (
    <div className="mt-4 space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3">
          <p className="flex items-center gap-1.5 text-[var(--text)]">
            <span className={`inline-flex text-[#fb923c] ${flamePulse ? "flame-pulse" : ""}`} aria-hidden="true"><FlameIcon size={20} /></span>
            <span className="font-display text-2xl font-black">{snap.streak > 0 ? `${snap.streak} day${snap.streak === 1 ? "" : "s"}` : "0 days"}</span>
          </p>
          <p className="mt-0.5 text-xs font-semibold text-[var(--muted)]">Day streak</p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
            {snap.streak > 0 ? "Visit a site every day to keep it going — miss a day and it resets to 0." : "Visit a site today to start your streak."}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3">
          <p className="font-display text-2xl font-black text-[var(--text)]">Level {snap.level}</p>
          <p className="mt-0.5 text-xs font-semibold text-[var(--muted)]">{snap.levelName} · {snap.xp} XP</p>
          <span className="mt-2 block h-2 overflow-hidden rounded-full bg-[var(--surface)]" aria-hidden="true">
            <span className="xp-bar block h-full rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#22d3ee]" style={{ width: `${Math.round(snap.pct * 100)}%` }} />
          </span>
          <p className="mt-1.5 text-xs text-[var(--muted)]">
            {snap.nextLevel ? `${snap.xpInto} of ${snap.xpNeeded} XP to Level ${snap.nextLevel.level} · ${snap.nextLevel.name}` : "Top level — Master Explorer"}
          </p>
        </div>
      </div>

      <div>
        <h2 className="font-display flex items-center gap-2 text-lg font-extrabold text-[var(--text)]">
          <span className="text-[var(--accent)]"><TrophyIcon size={18} /></span> Collections
        </h2>
        <p className="mt-0.5 text-sm text-[var(--muted)]">
          {snap.discoveredCount} of {snap.totalPublic} public sites discovered. New site +10 XP · repeat visit +5 XP once a day · Ludo lap +25 XP.
        </p>
        <div className="mt-3 space-y-3">
          {snap.collections.map((c) => (
            <div key={c.id} className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3">
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-bold text-[var(--text)]">{c.title}</p>
                <p className="shrink-0 text-xs font-semibold text-[var(--muted)]">
                  {c.done ? "Complete" : `${c.collected} / ${c.total}`}
                </p>
              </div>
              <span className="mt-2 block h-2 overflow-hidden rounded-full bg-[var(--surface)]" aria-hidden="true">
                <span className="xp-bar block h-full rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#22d3ee]" style={{ width: `${Math.round((c.collected / c.total) * 100)}%` }} />
              </span>
              {!c.done && c.missing.length > 0 && (
                <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
                  Still missing:{" "}
                  {c.missing.slice(0, 6).map((s, i) => (
                    <span key={s.slug}>
                      {i > 0 && ", "}
                      <a href={s.home} target="_blank" rel="noopener noreferrer" onClick={() => recordClick(s.slug)}
                        className="font-semibold text-[var(--accent)] hover:underline">{s.name}</a>
                    </span>
                  ))}
                  {c.missing.length > 6 && <span> +{c.missing.length - 6} more — open the section to find them</span>}
                </p>
              )}
              {c.done && <p className="mt-2 text-xs font-semibold text-[#4ade80]">Complete — nice.</p>}
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-[var(--muted)]">
          Everything here is counted from your own visits on this device.{" "}
          <Link href="/" className="inline-block whitespace-nowrap font-semibold text-[var(--accent)] hover:underline">Back to discovering →</Link>
        </p>
      </div>
    </div>
  );
}
