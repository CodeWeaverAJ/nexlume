import Link from "next/link";
import { trendingSites, featuredSites, recentlyAdded, sectionById } from "../../lib/catalog";
import { SiteGrid, SiteCard } from "../../components/SiteCard";
import { SiteLogo } from "../../components/SiteLogo";
import { TrendIcon } from "../../components/Icons";

/** Canonical Trending page — static grids, NOT a marquee (the marquee
 *  lives on the home page). Header, blurb, then three sections: the
 *  trending pages on the big sites, Popular in the hub (badge "hot",
 *  non-adult), and Recently added chips. No count line, no sort/filter. */
export default function TrendingPage() {
  const trending = trendingSites(false);
  const popular = featuredSites(false).filter((s) => s.badge === "hot" && s.sectionId !== "adult");
  const recent = recentlyAdded(false);
  return (
    <div className="space-y-10 pt-6">
      <div>
        <Link href="/" className="text-sm text-[var(--muted)] hover:text-[var(--text)]">← Home</Link>
        <div className="mt-4 flex items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <TrendIcon size={28} />
          </span>
          <div>
            <h1 className="font-display text-3xl font-black text-[var(--text)]">Trending</h1>
            <p className="mt-1 max-w-2xl text-[var(--muted)]">Only trending — straight to what&apos;s hot on the biggest sites, plus the hub&apos;s own top picks.</p>
          </div>
        </div>
      </div>

      <section>
        <h2 className="text-xl font-bold text-[var(--text)]">Trending pages on the big sites</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">Each link opens that site&apos;s own trending page.</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {trending.map(({ site, label, note }) => (
            <a key={site.slug} href={site.fresh || site.home} target="_blank" rel="noopener noreferrer"
              className="card card-hover block p-4">
              <span className="block font-bold text-[var(--text)]">{label}</span>
              <span className="mt-0.5 block text-xs text-[var(--muted)]">{note}</span>
            </a>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[var(--text)]">Popular in the hub</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">NexLume&apos;s top picks — the sites worth knowing first.</p>
        <div className="mt-4"><SiteGrid sites={popular} /></div>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[var(--text)]">Recently added</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {recent.map((s) => (
            <Link key={s.slug} href={`/website/${s.slug}`}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] py-1.5 pl-1.5 pr-3 text-sm font-semibold text-[var(--text)] hover:border-[var(--accent)]">
              <SiteLogo name={s.name} home={s.home} size="xs" />
              <span>{s.name}</span>
              <span className="text-xs font-normal text-[var(--muted)]">{sectionById.get(s.sectionId)?.title}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
