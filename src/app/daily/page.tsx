import Link from "next/link";
import { dailySite, visibleSites, todayISO, shiftDayISO } from "../../lib/catalog";
import { SiteCard } from "../../components/SiteCard";

export default function DailyPage() {
  const today = todayISO(); // YYYY-MM-DD (UTC)
  const { site, dayIndex } = dailySite(today, false);
  const total = visibleSites(false).length;
  const y = shiftDayISO(today, -1);
  const tomorrow = shiftDayISO(today, 1);
  const yesterdaySite = dailySite(y, false).site;
  const tomorrowSite = dailySite(tomorrow, false).site;
  return (
    <div className="space-y-10 pt-6">
      <div className="text-center">
        <h1 className="text-3xl font-black text-[var(--text)]">Daily Discovery</h1>
        <p className="mx-auto mt-2 max-w-xl text-[var(--muted)]">
          One site a day, picked deterministically from the catalog — the same pick for everyone, every day.
          Today is day {dayIndex + 1} of {total} in the daily rotation. The rotation covers the {total} non-adult
          sites — the 29 Adults Only sites are not in it. {total} + 29 = 147 sites in total.
        </p>
      </div>

      <section>
        <h2 className="mb-4 text-center text-sm font-semibold uppercase tracking-widest text-[var(--accent)]">Today · {today}</h2>
        <div className="mx-auto max-w-xl"><SiteCard site={site} /></div>
        <p className="mx-auto mt-4 max-w-xl text-center text-sm text-[var(--muted)]">
          Why this one? {site.desc}
        </p>
        <div className="mt-4 text-center">
          <Link href={`/website/${site.slug}`} className="btn-primary px-5 py-2.5 text-sm">Open {site.name}</Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--muted)]">Yesterday · {y}</p>
          <p className="mt-2 font-bold text-[var(--text)]">{yesterdaySite.name}</p>
          <p className="mt-1 line-clamp-2 text-sm text-[var(--muted)]">{yesterdaySite.desc}</p>
          <Link href={`/website/${yesterdaySite.slug}`} className="mt-3 inline-block text-sm font-semibold text-[var(--accent)]">View →</Link>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--muted)]">Tomorrow · {tomorrow}</p>
          <p className="mt-2 font-bold text-[var(--text)]">{tomorrowSite.name}</p>
          <p className="mt-1 line-clamp-2 text-sm text-[var(--muted)]">{tomorrowSite.desc}</p>
          <Link href={`/website/${tomorrowSite.slug}`} className="mt-3 inline-block text-sm font-semibold text-[var(--accent)]">View →</Link>
        </div>
      </section>
    </div>
  );
}
