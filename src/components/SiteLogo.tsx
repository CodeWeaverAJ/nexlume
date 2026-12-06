"use client";
import { useState } from "react";
import { faviconUrl, siteInitials } from "../lib/siteMeta";

/** Real site logo in a clean circle: ONLY the site's own favicon, no
 *  coloured tile behind it. The logo comes from Google's favicon service
 *  for the site's real home domain (verified live: real logo at 128px,
 *  404 for unknown hosts). If it fails to load, the site's initials show
 *  in the same clean white circle — never a broken image or an empty
 *  coloured box. */
export function SiteLogo({ name, home, size = "md" }: { name: string; home: string; size?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl" }) {
  const [failed, setFailed] = useState(false);
  const url = faviconUrl(home);
  const cls = size === "lg" ? "h-20 w-20 text-2xl"
    : size === "2xl" ? "h-16 w-16 text-xl"
    : size === "xl" ? "h-14 w-14 text-base"
    : size === "xs" ? "h-[30px] w-[30px] text-xs"
    : size === "sm" ? "tile-sm" : "";
  if (!url || failed) {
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
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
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
