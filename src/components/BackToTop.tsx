"use client";
import { useEffect, useRef, useState } from "react";

/** Back-to-top, as in the original: NOT permanent — it appears only on a
 *  fast scroll up (or at the page end) and hides again after 5s.
 *  Bottom-left, 48px primary circle. */
export function BackToTop() {
  const [show, setShow] = useState(false);
  const lastY = useRef(0);
  const lastT = useRef(0);
  const hideAt = useRef(0);

  useEffect(() => {
    function onScroll() {
      const y = window.scrollY;
      const now = performance.now();
      const dt = now - lastT.current;
      const speed = dt > 0 ? Math.abs(y - lastY.current) / dt : 0; // px per ms
      const atEnd = window.innerHeight + y >= document.body.scrollHeight - 4;
      if ((speed > 1.4 && y < lastY.current) || atEnd) {
        setShow(true);
        hideAt.current = now + 5000;
      }
      lastY.current = y;
      lastT.current = now;
    }
    function tick() {
      if (show && performance.now() > hideAt.current) setShow(false);
      requestAnimationFrame(tick);
    }
    lastY.current = window.scrollY;
    lastT.current = performance.now();
    window.addEventListener("scroll", onScroll, { passive: true });
    const raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [show]);

  if (!show) return null;
  return (
    <button
      type="button"
      aria-label="Back to top"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className="btn-primary fixed bottom-5 left-4 z-40 h-12 w-12 rounded-full text-lg"
    >
      ↑
    </button>
  );
}
