"use client";
import { useEffect, useRef } from "react";

/** Soft radial light following the pointer across the hero.
 *  Desktop only: renders nothing on touch/coarse pointers or
 *  under prefers-reduced-motion, and positions with rAF-throttled
 *  transform3d (compositor only). The parent must be positioned
 *  (the hero section is relative). */
export function CursorGlow() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const parent = el.parentElement;
    if (!parent) return;
    let raf = 0;
    let x = -999;
    let y = -999;
    const apply = () => {
      raf = 0;
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };
    const onMove = (e: PointerEvent) => {
      const r = parent.getBoundingClientRect();
      x = e.clientX - r.left;
      y = e.clientY - r.top;
      if (!raf) raf = requestAnimationFrame(apply);
      el.classList.add("on");
    };
    const onLeave = () => el.classList.remove("on");
    parent.addEventListener("pointermove", onMove, { passive: true });
    parent.addEventListener("pointerleave", onLeave);
    return () => {
      parent.removeEventListener("pointermove", onMove);
      parent.removeEventListener("pointerleave", onLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return <div ref={ref} className="cursor-glow" aria-hidden="true" />;
}
