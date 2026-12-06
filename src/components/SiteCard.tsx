"use client";
import { useState } from "react";
import Link from "next/link";
import { useLang } from "./LangProvider";
import { getBookmarks, toggleBookmark, recordClick } from "../lib/store";
import { StarIcon, StarFilled, ExternalIcon } from "./Icons";
import { SiteLogo, clampWords } from "./SiteLogo";

export type SiteLite = {
  slug: string; name: string; home: string; desc: string; tags: string[];
  free: boolean; badge: string; badgeText: string; init: string; sectionId: string;
};

export function SiteCard({ site }: { site: SiteLite }) {
  const { t } = useLang();
  // Lazy init (client-only read): server renders unsaved, client corrects on first render.
  const [saved, setSaved] = useState(() => typeof window === "undefined" ? false : getBookmarks().includes(site.slug));
  return (
    <article className="card group flex flex-col gap-2 p-4">
      <div className="flex items-start justify-between gap-2">
        <Link href={`/website/${site.slug}`} className="flex items-center gap-3 min-w-0">
          <SiteLogo name={site.name} home={site.home} />
          <span className="min-w-0">
            <span className="block truncate font-semibold text-[var(--text)] group-hover:text-[var(--accent)]">{site.name}</span>
            <span className="block text-xs text-[var(--muted)]">{site.badgeText || (site.free ? t("free") : t("paid"))}</span>
          </span>
        </Link>
        <button
          type="button"
          aria-label={saved ? `Remove ${site.name} from bookmarks` : `Bookmark ${site.name}`}
          aria-pressed={saved}
          onClick={() => setSaved(toggleBookmark(site.slug).includes(site.slug))}
          className="shrink-0 rounded-full p-1.5 text-[var(--accent)] hover:bg-[var(--surface2)]"
        >
          {saved ? <StarFilled size={18} /> : <StarIcon size={18} />}
        </button>
      </div>
      <p className="break-words text-sm leading-snug text-[var(--muted)]">{clampWords(site.desc, 110)}</p>
      <div className="mt-auto flex items-center justify-between gap-2 pt-1">
        <span className={`pill ${site.free ? "pill-free" : "pill-paid"}`}>{site.free ? t("free") : t("paid")}</span>
        <a href={site.home} target="_blank" rel="noopener noreferrer" onClick={() => recordClick(site.slug)}
          className="btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-sm">
          {t("visit")} <ExternalIcon size={14} />
        </a>
      </div>
    </article>
  );
}

export function SiteGrid({ sites }: { sites: SiteLite[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {sites.map((s) => <SiteCard key={s.slug} site={s} />)}
    </div>
  );
}
