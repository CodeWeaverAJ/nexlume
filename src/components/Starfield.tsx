"use client";
import { useMemo, type CSSProperties } from "react";

/** Deterministic PRNG (mulberry32) — a fixed seed, so the server
 *  and the client render exactly the same stars. Random positions
 *  at render time would be a hydration mismatch. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Particle starfield: CSS-only twinkling stars (~60) + one
 *  shooting star every 15s, visible ~2.5s per crossing — bright
 *  and slow enough to catch in a screenshot. Night-sky,
 *  another-world feel, near free (opacity animation on 1–2px
 *  dots). Under prefers-reduced-motion the stars sit still at
 *  half opacity and the shooting star never fires (see
 *  globals.css). */
export function Starfield({ count = 60, faint = false, className = "" }: { count?: number; faint?: boolean; className?: string }) {
  const stars = useMemo(() => {
    const rnd = mulberry32(20261207);
    return Array.from({ length: count }, () => ({
      left: rnd() * 100,
      top: rnd() * 100,
      size: rnd() < 0.7 ? 1 : 2,
      delay: rnd() * 6,
      dur: 2.4 + rnd() * 3.6,
      o: 0.3 + rnd() * 0.45,
    }));
  }, [count]);
  return (
    <div className={`starfield ${faint ? "starfield-faint" : ""} ${className}`} aria-hidden="true">
      {stars.map((s, i) => {
        const style = {
          left: `${s.left.toFixed(2)}%`,
          top: `${s.top.toFixed(2)}%`,
          width: s.size,
          height: s.size,
          animationDelay: `${s.delay.toFixed(2)}s`,
          animationDuration: `${s.dur.toFixed(2)}s`,
          "--so": s.o.toFixed(2),
        } as CSSProperties;
        return <span key={i} className="star" style={style} />;
      })}
      <span className="shooting-star" />
    </div>
  );
}
