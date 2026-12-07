"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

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
 *  unaffected. router.push keeps its default scroll-to-top. */
export function ViewTransitionNav() {
  const router = useRouter();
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
