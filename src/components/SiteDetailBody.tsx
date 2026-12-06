"use client";
import { useState } from "react";
import Link from "next/link";
import { useLang } from "./LangProvider";
import { getBookmarks, toggleBookmark, recordClick } from "../lib/store";
import { StarIcon, StarFilled, ExternalIcon } from "./Icons";
import { SiteCard, type SiteLite } from "./SiteCard";
import { SiteLogo } from "./SiteLogo";

export function SiteDetailBody({ site, related }: { site: SiteLite; related: SiteLite[] }) {
  const { t } = useLang();
  const [saved, setSaved] = useState(() => typeof window === "undefined" ? false : getBookmarks().includes(site.slug));
  return (
    <div className="space-y-8 pt-6">
      <Link href={`/category/${site.sectionId}`} className="text-sm text-[var(--muted)] hover:text-[var(--text)]">← <T2 k="back" /></Link>
      <div className="card flex flex-col gap-5 p-6 sm:flex-row">
        <SiteLogo name={site.name} home={site.home} size="lg" />
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-black text-[var(--text)]">{site.name}</h1>
          <p className="mt-2 break-words text-[var(--muted)]">{site.desc}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className={`pill ${site.free ? "pill-free" : "pill-paid"}`}>{site.free ? t("free") : t("paid")}</span>
            {site.tags.map((tag) => <span key={tag} className="pill bg-[var(--surface2)] text-[var(--muted)]">{tag}</span>)}
            {site.badgeText && <span className="pill bg-[var(--surface2)] text-[var(--accent)]">{site.badgeText}</span>}
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <a href={site.home} target="_blank" rel="noopener noreferrer" onClick={() => recordClick(site.slug)}
              className="btn-primary px-5 py-2.5">{t("visit")} <ExternalIcon size={15} /></a>
            <button type="button" onClick={() => setSaved(toggleBookmark(site.slug).includes(site.slug))}
              className="btn-ghost px-5 py-2.5" aria-pressed={saved}>
              {saved ? <StarFilled size={16} /> : <StarIcon size={16} />} {saved ? "Saved" : "Bookmark"}
            </button>
          </div>
        </div>
      </div>
      {related.length > 0 && (
        <section>
          <h2 className="mb-4 text-xl font-bold text-[var(--text)]"><T2 k="related" /></h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((s) => <SiteCard key={s.slug} site={s} />)}
          </div>
        </section>
      )}
    </div>
  );
}
function T2({ k }: { k: "back" | "related" }) {
  const { t } = useLang();
  return <>{t(k)}</>;
}
