"use client";
import { useState } from "react";
import { useLang } from "./LangProvider";
import { SiteGrid, type SiteLite } from "./SiteCard";
import { getClicks } from "../lib/store";

/** Trending derived from real local click counts; falls back to Featured. */
export function TrendingSection({ featured }: { featured: SiteLite[] }) {
  const { t } = useLang();
  // Ranked once from real local click counts at first render; no fake numbers.
  const [{ sites, label }] = useState(() => {
    if (typeof window === "undefined") return { sites: featured, label: "featured" as const };
    const clicks = getClicks();
    const ranked = [...featured]
      .filter((s) => (clicks[s.slug] ?? 0) > 0)
      .sort((a, b) => (clicks[b.slug] ?? 0) - (clicks[a.slug] ?? 0));
    return ranked.length >= 3
      ? { sites: ranked.slice(0, 8), label: "trending" as const }
      : { sites: featured, label: "featured" as const };
  });
  return (
    <section id="trending" aria-label={t("trendingNow")}>
      <h2 className="mb-1 text-2xl font-bold text-[var(--text)]">{t("trendingNow")}</h2>
      <p className="mb-5 text-sm text-[var(--muted)]">
        {label === "trending" ? "Most visited by you, on this device." : "No visits tracked yet on this device — showing Featured instead."}
      </p>
      <SiteGrid sites={sites.slice(0, 8)} />
    </section>
  );
}
