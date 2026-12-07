"use client";
import { useEffect, useRef } from "react";

/** Pause infinite CSS animations while the element is off-screen: an
 *  IntersectionObserver toggles `.anim-paused` on the element itself
 *  (see globals.css — it sets animation-play-state: paused on the
 *  animated descendants). The hero sky (aurora ribbons, 60 twinkling
 *  stars, roaming beams) otherwise animates forever even after the
 *  user scrolls past it — on phones that is dozens of composited
 *  layers + big blurs burning frames for nothing, and AJ's phone
 *  felt it as lag. Pausing off-screen costs nothing visually and
 *  gives the frames back to scrolling. */
export function usePauseOffscreen<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => el.classList.toggle("anim-paused", !e.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return ref;
}
