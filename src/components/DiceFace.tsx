"use client";
import { useEffect, useRef, useState } from "react";

/**
 * DiceFace — the ORIGINAL NexLume dice. Deliberately NOT a 3D cube: the
 * original never had one. It is a flat white rounded square with dark
 * pips (#2a1548) that cycles faces 1→6 during a ~720ms tumble with a
 * 2D rotate/scale wobble (.dice-rolling) and an idle bounce (.dice-idle).
 * That face-cycling + wobble + shuffling name is what reads as "really
 * rolling" on a phone.
 */

export const DICE_PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

export function DiceFace({ value, size = 56, rolling = false, idle = false, className = "" }: {
  value: number; size?: number; rolling?: boolean; idle?: boolean; className?: string;
}) {
  const pips = DICE_PIPS[value] ?? DICE_PIPS[1];
  // Padding is set in PIXELS from the die's own size, never as a CSS
  // percentage: percentage padding resolves against the CONTAINING BLOCK's
  // width, not the die. The port's restore used `padding: 12%` in CSS, so
  // in a full-width flex column the padding became 12% of ~576px = 69px
  // on a 52px die — the used width clamped to the padding alone (138px),
  // the content box collapsed to 0, and every pip measured 0x0: the die
  // looked like a blank white square in every frame of the tumble, on
  // /discover AND /ludo. (The artifact never hit this because its rolling
  // die always sat inside an inline-flex shrink-to-fit wrapper.) Pixel
  // padding reproduces the same 12% look at every size, in any parent.
  const pad = Math.max(2, Math.round(size * 0.12));
  return (
    <div
      className={`dice-face ${rolling ? "dice-rolling" : ""} ${idle && !rolling ? "dice-idle" : ""} ${className}`}
      style={{ width: size, height: size, padding: pad }}
      role="img"
      aria-label={`Dice showing ${value}`}
    >
      {Array.from({ length: 9 }, (_, i) => (
        <span key={i}>{pips.includes(i) ? <span className="pip" /> : null}</span>
      ))}
    </div>
  );
}

/** Run the canonical tumble: face cycles 1→2→…→6→1 with gaps easing
 *  55ms → ~190ms over `duration` ms, then lands on `target`. Calls
 *  onFace for every shown face (so a shuffling name can follow it) and
 *  onDone when it lands. */
export function useDiceTumble(duration = 720) {
  const [face, setFace] = useState(1);
  const [rolling, setRolling] = useState(false);
  const rafRef = useRef(0);
  const startRef = useRef(0);
  const lastFaceAtRef = useRef(0);
  const faceRef = useRef(1);

  function tumble(target: number, onFace?: (f: number) => void, onDone?: () => void) {
    cancelAnimationFrame(rafRef.current);
    setRolling(true);
    startRef.current = performance.now();
    lastFaceAtRef.current = startRef.current;
    faceRef.current = 1;
    setFace(1);
    const step = (now: number) => {
      const elapsed = now - startRef.current;
      if (elapsed >= duration) {
        setFace(target);
        faceRef.current = target;
        onFace?.(target);
        setRolling(false);
        onDone?.();
        return;
      }
      // Gap eases 55ms → ~190ms as the tumble slows down.
      const gap = 55 + (elapsed / duration) * 135;
      if (now - lastFaceAtRef.current >= gap) {
        lastFaceAtRef.current = now;
        const next = (faceRef.current % 6) + 1;
        faceRef.current = next;
        setFace(next);
        onFace?.(next);
      }
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  }

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);
  return { face, rolling, tumble };
}
