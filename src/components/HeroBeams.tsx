"use client";
import { usePauseOffscreen } from "./usePauseOffscreen";

/** BackgroundBeams — the original hero's 6 SVG beams (violet + cyan
 *  gradients, dash animation 15–24s); on phones only the first 3 show.
 *  Pauses while off-screen (usePauseOffscreen) like the aurora and
 *  stars — the dashoffset animation repaints the hero every frame,
 *  which is wasted work once the user has scrolled past it. */
export function HeroBeams() {
  const ref = usePauseOffscreen<HTMLDivElement>();
  const beams: { d: string; g: string; w: number; dur: number; extra?: string }[] = [
    { d: "M-20 70 C 240 10, 480 150, 760 70 S 1120 130, 1240 60", g: "url(#beam-violet)", w: 1.6, dur: 15 },
    { d: "M-20 150 C 260 90, 520 210, 800 140 S 1140 200, 1240 140", g: "url(#beam-cyan)", w: 1.3, dur: 19 },
    { d: "M-20 230 C 280 170, 540 290, 820 220 S 1160 280, 1240 220", g: "url(#beam-violet)", w: 1.5, dur: 22 },
    { d: "M-20 310 C 300 250, 560 360, 840 300 S 1180 350, 1240 300", g: "url(#beam-cyan)", w: 1.1, dur: 17, extra: "hidden sm:block" },
    { d: "M-20 380 C 320 330, 580 410, 860 360 S 1180 400, 1240 370", g: "url(#beam-violet)", w: 1.4, dur: 24, extra: "hidden sm:block" },
    { d: "M-20 30 C 220 90, 500 0, 780 50 S 1100 10, 1240 40", g: "url(#beam-cyan)", w: 1.2, dur: 21, extra: "hidden sm:block" },
  ];
  return (
    <div ref={ref} className="hero-beams" aria-hidden="true">
      <svg viewBox="0 0 1200 420" preserveAspectRatio="none" fill="none">
        <defs>
          <linearGradient id="beam-violet" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#8b5cf6" />
            <stop offset="1" stopColor="#c084fc" />
          </linearGradient>
          <linearGradient id="beam-cyan" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#22d3ee" />
            <stop offset="1" stopColor="#8b5cf6" />
          </linearGradient>
        </defs>
        {beams.map((b, i) => (
          <path key={i} d={b.d} stroke={b.g} strokeWidth={b.w} className={b.extra ?? ""} style={{ animationDuration: `${b.dur}s` }} />
        ))}
      </svg>
    </div>
  );
}
