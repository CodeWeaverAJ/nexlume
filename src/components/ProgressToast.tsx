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

  // Timers count VISIBLE time only. A Visit tap opens a new tab, so
  // NexLume goes to the background, and a wall-clock timer would
  // remove the pill before the user ever comes back to see it. While
  // hidden we freeze the remaining time; on return the pill resumes
  // and lives out its remaining visible time.
  //
  // MEASURED 7 Dec 2026 (real-device browser, 6 visits): the JS
  // freeze above DOES work — the "+10 XP" node was still in the DOM
  // right after returning — but the pill was NEVER visible in any
  // screenshot. The JS timer is not the culprit; the CSS animation
  // is. The animation is compositor-driven (transform/opacity), and
  // it keeps advancing while the tab is hidden, so by the time the
  // user returns it has already reached its 100% keyframe (opacity
  // 0, fill forwards) — a mounted but permanently invisible pill.
  // The no-navigation path proves it: a Ludo landing shows the pill
  // at opacity 1, in-viewport, animation running. So on return we
  // REMOUNT the pill (new key restarts the animation from 0%) and
  // re-arm the FULL 1.6s — the user has not seen it yet, so they get
  // the whole beat. While hidden we also set animation-play-state:
  // paused, so the animation cannot advance under us in the first
  // place. The keyframes start at opacity 1 (no fade-in), so the
  // pill is visible from the very first frame after the remount.
  const [paused, setPaused] = useState(false);
  const [epoch, setEpoch] = useState(0);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let gainTimer: ReturnType<typeof setTimeout> | undefined;
    let noteRemaining = 0;
    let noteStartedAt = 0;
    let gainRemaining = 0;
    let gainStartedAt = 0;
    let gainShown = false;
    const armNote = (ms: number) => {
      if (timer) clearTimeout(timer);
      noteRemaining = ms;
      noteStartedAt = Date.now();
      timer = setTimeout(() => { setNote(null); noteRemaining = 0; }, ms);
    };
    const armGain = (ms: number) => {
      if (gainTimer) clearTimeout(gainTimer);
      gainRemaining = ms;
      gainStartedAt = Date.now();
      gainTimer = setTimeout(() => { setGain(null); gainRemaining = 0; gainShown = false; }, ms);
    };
    const onVisibility = () => {
      if (document.hidden) {
        setPaused(true);
        if (gainTimer) { gainRemaining = Math.max(0, gainRemaining - (Date.now() - gainStartedAt)); clearTimeout(gainTimer); gainTimer = undefined; }
        if (timer) { noteRemaining = Math.max(0, noteRemaining - (Date.now() - noteStartedAt)); clearTimeout(timer); timer = undefined; }
      } else {
        // Back in view: the pill was invisible while hidden (its
        // animation ran to opacity 0), so remount it and give the
        // user the FULL beat — a leftover partial second is not
        // enough to notice, and they have seen nothing so far.
        setPaused(false);
        if (gainShown && gainRemaining > 0) { setEpoch((e) => e + 1); armGain(1600); }
        else if (gainShown) { setGain(null); gainShown = false; }
        if (noteRemaining > 0) armNote(noteRemaining);
        else setNote(null);
      }
    };
    const onProgress = (e: Event) => {
      const d = (e as CustomEvent<ProgressEventDetail>).detail;
      const parts: string[] = [];
      if (d.levelUp) parts.push(`Level ${d.levelUp.level} — ${d.levelUp.name}`);
      for (const c of d.completed ?? []) parts.push(`${c.title} collection complete`);
      if (parts.length > 0) {
        setNote(parts.join(" · "));
        armNote(4200);
      }
      if (d.gained > 0) {
        setGain({ gained: d.gained, streakDay: Boolean(d.streakDay), streak: d.streak ?? 0, key: Date.now() });
        gainShown = true;
        armGain(1600);
      }
    };
    window.addEventListener("nexlume:progress", onProgress);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("nexlume:progress", onProgress);
      document.removeEventListener("visibilitychange", onVisibility);
      clearTimeout(timer);
      clearTimeout(gainTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      {gain && (
        <div
          key={`${gain.key}-${epoch}`}
          role="status"
          style={paused ? { animationPlayState: "paused" } : undefined}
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
