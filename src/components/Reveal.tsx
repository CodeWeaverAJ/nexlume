"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

/** One-time scroll reveal: a section fades + rises gently the first
 *  time it enters the viewport, then stays. No re-animation on every
 *  scroll, no layout shift (opacity/transform only). With
 *  prefers-reduced-motion the content simply shows. `delay` staggers
 *  siblings (e.g. cards in a grid: 0 / 60 / 120ms per column). */
export function Reveal({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setVisible(true); return; }
    const io = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setVisible(true); io.disconnect(); } },
      { threshold: 0.05, rootMargin: "0px 0px -32px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={`reveal ${visible ? "visible" : ""} ${className}`} style={delay > 0 ? { transitionDelay: `${delay}ms` } : undefined}>
      {children}
    </div>
  );
}
