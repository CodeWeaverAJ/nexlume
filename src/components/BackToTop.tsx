"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

/** Back-to-top: NOT permanent — it appears only on a fast scroll up (or
 *  at the page end) and fades out again after 1.5s of no scrolling, so
 *  it never sits on top of content for long. Small: a 36px circle, not
 *  the old 48px one. Bottom-left, docked ABOVE the bottom tab bar
 *  (bottom calc(96px + safe-area)) — the port once had it at bottom-5,
 *  so it sat ON TOP of the Home tab on phones. Hidden on /freya (a
 *  chat page has no page to top) and while the phone keyboard is open
 *  (.kb-open). */
export function BackToTop() {
  const pathname = usePathname();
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
        hideAt.current = now + 1500;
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

  if (!show || pathname === "/freya" || pathname === "/nyra") return null;
  return (
    <button
      type="button"
      aria-label="Back to top"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className="back-to-top btn-primary fixed bottom-[calc(96px+env(safe-area-inset-bottom,0px))] left-4 z-40 h-9 w-9 rounded-full text-sm sm:left-6 lg:bottom-5"
    >
      ↑
    </button>
  );
}
