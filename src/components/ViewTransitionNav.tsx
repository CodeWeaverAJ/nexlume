"use client";
import { useEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";

type VTDocument = Document & { startViewTransition?: (cb: () => void | Promise<void>) => void };

/** Smooth page transitions via the View Transitions API: internal
 *  link taps crossfade/slide (200ms, see globals.css) instead of
 *  snapping. Capture-phase listener, so it also covers links whose
 *  React handlers stopPropagation (e.g. Details links inside site
 *  cards) — those handlers still run (recordClick etc.), only the
 *  navigation itself is wrapped.
 *  Guards: left-click only, no modifier keys, no target/_blank,
 *  no download, no same-page hash, no data-no-vt escape hatch,
 *  no startViewTransition support → plain navigation (fallback),
 *  prefers-reduced-motion → plain navigation. Back/forward are
 *  never intercepted (popstate), so they navigate normally. The
 *  18+ gate is modal/state-based, not link navigation, so it is
 *  unaffected.
 *  Scroll: a push navigation inside startViewTransition does NOT
 *  scroll to the top — the new page keeps the old page's scrollY,
 *  so from a scrolled-down homepage every tab (Bookmarks, Adult,
 *  Profile…) landed mid-page, right below the footer Freya card.
 *  The pathname effect below fixes that: every push navigation
 *  lands at the very top. Back/forward are exempt (popstate flag)
 *  so the browser/Next scroll restoration still works there, and
 *  hash links are exempt so the browser can find the anchor. */
export function ViewTransitionNav() {
  const router = useRouter();
  const pathname = usePathname();
  const isPopRef = useRef(false);
  const firstRunRef = useRef(true);
  useEffect(() => {
    const onPop = () => { isPopRef.current = true; };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  useEffect(() => {
    if (firstRunRef.current) { firstRunRef.current = false; return; }
    if (isPopRef.current) { isPopRef.current = false; return; }
    if (window.location.hash) return;
    // "instant", not the default: html has scroll-behavior: smooth, so a
    // plain scrollTo(0, 0) animates down over ~1s and a check (or a fast
    // thumb) still sees the page mid-scroll after landing.
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
  useEffect(() => {
    const doc = document as VTDocument;
    if (!doc.startViewTransition) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const a = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a) return;
      const href = a.getAttribute("href");
      if (!href || !href.startsWith("/") || href.startsWith("//")) return;
      if (a.target && a.target !== "_self") return;
      if (a.hasAttribute("download") || a.dataset.noVt !== undefined) return;
      let url: URL;
      try {
        url = new URL(href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      e.preventDefault();
      const dest = url.pathname + url.search + url.hash;
      doc.startViewTransition(() => {
        void router.push(dest);
      });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);
  return null;
}
