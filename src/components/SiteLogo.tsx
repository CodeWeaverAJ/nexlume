"use client";
import { useEffect, useState } from "react";
import { faviconSources, siteInitials } from "../lib/siteMeta";

/** Real site logo in a clean circle: ONLY the site's own favicon, no
 *  coloured tile behind it. The logo is tried through a chain of sources
 *  (Google's favicon service by host, then by apex domain, then
 *  DuckDuckGo's icon service, then the site's own /favicon.ico) — one
 *  failure steps to the next instead of giving up. Only when every
 *  source genuinely fails do the site's initials show in the same clean
 *  white circle — never a broken image or an empty coloured box. */
/** Perf (8 Dec 2026 — AJ: site lags): a favicon URL that failed once in
 *  this session is remembered and skipped on every later card — without
 *  this, each failing logo re-requested the same dead URL on every
 *  remount (back-navigation, list re-order), each failure re-rendering
 *  the card and stepping to the next slow source. The chain itself is
 *  unchanged: Google → apex → DuckDuckGo → site favicon → initials. */
const failedSrcs = new Set<string>();
function firstUnfailed(sources: string[]): number {
  for (let i = 0; i < sources.length; i++) if (!failedSrcs.has(sources[i])) return i;
  return sources.length;
}

export function SiteLogo({ name, home, size = "md" }: { name: string; home: string; size?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl" }) {
  const sources = faviconSources(home);
  const [srcIndex, setSrcIndex] = useState(() => firstUnfailed(sources));
  // A reused tile (list re-order, a different site landing in the same
  // slot) starts over at the first source instead of keeping the old
  // site's failure.
  useEffect(() => { setSrcIndex(firstUnfailed(sources)); }, [home]);
  const url = sources[srcIndex];
  const cls = size === "lg" ? "h-20 w-20 text-2xl"
    : size === "2xl" ? "h-16 w-16 text-xl"
    : size === "xl" ? "h-14 w-14 text-base"
    : size === "xs" ? "h-[30px] w-[30px] text-xs"
    : size === "sm" ? "tile-sm" : "";
  if (!url) {
    return (
      <span className={`tile ${cls}`} aria-hidden="true">
        {siteInitials(name)}
      </span>
    );
  }
  return (
    <span className={`tile overflow-hidden ${cls}`} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt=""
        loading="lazy"
        fetchPriority="low"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => {
          failedSrcs.add(url);
          setSrcIndex((i) => {
            let n = i + 1;
            while (n < sources.length && failedSrcs.has(sources[n])) n++;
            return n;
          });
        }}
        className="h-full w-full object-contain p-1.5"
      />
    </span>
  );
}

/** Cut text at a word boundary so descriptions never end mid-word. */
export function clampWords(text: string, max = 110): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 40 ? cut.slice(0, lastSpace) : cut).trimEnd() + "…";
}
