"use client";
import { useRef, type MouseEvent, type ReactNode } from "react";

/** Magnetic wrapper (desktop only): a primary button drifts a few
 *  px toward the cursor and eases back on leave. Touch devices
 *  never run it — the pointer check gates the handlers, so phones
 *  pay nothing and taps never move under the finger (the same
 *  mid-tap movement that once broke new-tab opening). */
export function Magnetic({ children, strength = 5, className = "" }: { children: ReactNode; strength?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const fine = () =>
    typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  function onMove(e: MouseEvent) {
    const el = ref.current;
    if (!el || !fine()) return;
    const r = el.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    el.style.transition = "transform .12s ease-out";
    el.style.transform = `translate3d(${(dx * strength).toFixed(1)}px, ${(dy * strength).toFixed(1)}px, 0)`;
  }
  function onLeave() {
    const el = ref.current;
    if (!el) return;
    el.style.transition = "transform .35s cubic-bezier(.22,1,.36,1)";
    el.style.transform = "";
  }
  return (
    <span ref={ref} className={`magnetic ${className}`} onMouseMove={onMove} onMouseLeave={onLeave}>
      {children}
    </span>
  );
}
