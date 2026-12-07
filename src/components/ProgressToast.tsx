"use client";
import { useEffect, useState } from "react";
import { TrophyIcon, FlameIcon } from "./Icons";
import type { ProgressEventDetail } from "../lib/progress";

/** Global celebration toast: level-ups and completed collections only —
 *  a small note near the bottom, gone after a few seconds. Never fires
 *  for an ordinary visit (that would get noisy fast).
 *  Plus the gain floater: every XP gain shows a small "+10 XP" pill
 *  that rises and fades (1.6s) — the strip used to update its numbers
 *  silently, so a viewer never SAW themselves gaining points. The
 *  floater is global (bottom centre), so it is visible wherever the
 *  gain happened — a card, a Ludo landing, a dice roll. When the gain
 *  is also a new streak day it says so, with the flame. Calm by
 *  design: one small pill, no bounce, no confetti — and under
 *  prefers-reduced-motion it appears statically (no rise/fade) for
 *  its 1.6s lifetime instead of vanishing: the global reduced-motion
 *  rule flattens animations to 0.01ms, which used to land the floater
 *  on its 100% keyframe (opacity 0) so it never showed at all. */
export function ProgressToast() {
  const [note, setNote] = useState<string | null>(null);
  const [gain, setGain] = useState<{ gained: number; streakDay: boolean; streak: number; key: number } | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let gainTimer: ReturnType<typeof setTimeout> | undefined;
    const onProgress = (e: Event) => {
      const d = (e as CustomEvent<ProgressEventDetail>).detail;
      const parts: string[] = [];
      if (d.levelUp) parts.push(`Level ${d.levelUp.level} — ${d.levelUp.name}`);
      for (const c of d.completed ?? []) parts.push(`${c.title} collection complete`);
      if (parts.length > 0) {
        setNote(parts.join(" · "));
        clearTimeout(timer);
        timer = setTimeout(() => setNote(null), 4200);
      }
      if (d.gained > 0) {
        clearTimeout(gainTimer);
        setGain({ gained: d.gained, streakDay: Boolean(d.streakDay), streak: d.streak ?? 0, key: Date.now() });
        gainTimer = setTimeout(() => setGain(null), 1600);
      }
    };
    window.addEventListener("nexlume:progress", onProgress);
    return () => { window.removeEventListener("nexlume:progress", onProgress); clearTimeout(timer); clearTimeout(gainTimer); };
  }, []);

  return (
    <>
      {gain && (
        <div
          key={gain.key}
          role="status"
          className="xp-float fixed bottom-[calc(216px+env(safe-area-inset-bottom))] left-1/2 z-[70] flex max-w-[92vw] -translate-x-1/2 items-center gap-1.5 rounded-full border border-[var(--accent)]/60 bg-[var(--surface2)] px-3.5 py-1.5 text-sm font-extrabold text-[var(--text)] shadow-[0_12px_30px_-8px_rgb(0_0_0/0.7)] lg:bottom-24"
        >
          <span className="text-[var(--accent)]">+{gain.gained} XP</span>
          {gain.streakDay && (
            <span className="flex items-center gap-1 text-[#fb923c]">
              <FlameIcon size={15} /> Day {gain.streak} streak
            </span>
          )}
        </div>
      )}
      {note && (
        <div
          role="status"
          className="rise fixed bottom-[calc(168px+env(safe-area-inset-bottom))] left-1/2 z-[70] flex max-w-[92vw] -translate-x-1/2 items-center gap-2 rounded-full border border-[var(--lavender)]/50 bg-[var(--surface2)] px-4 py-2.5 text-sm font-bold text-[var(--text)] shadow-[0_12px_30px_-8px_rgb(0_0_0/0.7)] lg:bottom-6"
        >
          <span className="text-[var(--lavender)]"><TrophyIcon size={16} /></span>
          <span className="truncate">{note}</span>
        </div>
      )}
    </>
  );
}
