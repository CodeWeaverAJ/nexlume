"use client";
import { useState } from "react";
import { useLang } from "./LangProvider";
import { SiteGrid, type SiteLite } from "./SiteCard";
import { getClicks } from "../lib/store";

/** Trending is ranked ONLY from real local click counts on this device.
 *  With too few visits it shows an honest empty state — never a copy of
 *  Featured passed off as Trending. Featured sites appear separately,
 *  clearly labelled as editor's picks. */
export function TrendingSection({ featured, all }: { featured: SiteLite[]; all: SiteLite[] }) {
  const { t } = useLang();
  const [{ sites }] = useState(() => {
    if (typeof window === "undefined") return { sites: [] as SiteLite[] };
    const clicks = getClicks();
    return {
      sites: [...all]
        .filter((s) => (clicks[s.slug] ?? 0) > 0)
        .sort((a, b) => (clicks[b.slug] ?? 0) - (clicks[a.slug] ?? 0))
        .slice(0, 8),
    };
  });
  const hasTrending = sites.length >= 3;
  return (
    <section id="trending" aria-label={t("trendingNow")}>
      <h2 className="mb-1 text-2xl font-bold text-[var(--text)]">{t("trendingNow")}</h2>
      {hasTrending ? (
        <>
          <p className="mb-5 text-sm text-[var(--muted)]">Most visited by you, on this device.</p>
          <SiteGrid sites={sites} />
        </>
      ) : (
        <>
          <p className="mb-5 text-sm text-[var(--muted)]">
            Nothing trending on this device yet — visit a few sites and your most-visited will show up here.
          </p>
          <h3 className="mb-4 text-lg font-bold text-[var(--text)]">Popular picks</h3>
          <SiteGrid sites={featured.slice(0, 8)} />
        </>
      )}
    </section>
  );
}
