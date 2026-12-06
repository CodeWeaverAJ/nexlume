import Link from "next/link";
import { USE_CASES } from "../../lib/catalog";
import { CompassIcon, SparkleIcon, GradIcon, CodeIcon, FilmIcon, TrendIcon, BookIcon } from "../../components/Icons";

export const USE_CASE_ICONS: Record<string, React.ReactNode> = {
  sparkle: <SparkleIcon size={22} />, grad: <GradIcon size={22} />, code: <CodeIcon size={22} />,
  film: <FilmIcon size={22} />, trend: <TrendIcon size={22} />, book: <BookIcon size={22} />,
};

/** Canonical Use Cases index: back link, 56px compass tile, h1 "Use
 *  cases", subcopy, "{n} guides", then the guide cards (44px icon
 *  tile, title, blurb, "{n} sites →"). */
export default function UseCasesPage() {
  return (
    <div className="space-y-6 pt-6">
      <Link href="/" className="text-sm text-[var(--muted)] hover:text-[var(--text)]">← Home</Link>
      <div className="flex items-start gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
          <CompassIcon size={28} />
        </span>
        <div>
          <h1 className="font-display text-3xl font-black text-[var(--text)]">Use cases</h1>
          <p className="mt-1 max-w-2xl text-[var(--muted)]">Curated guides — each one lists only the sites from the hub that genuinely fit the job, with a short note on why each one is there.</p>
          <p className="mt-1 text-sm font-bold text-[var(--faint)]">{USE_CASES.length} guides</p>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {USE_CASES.map((uc) => (
          <Link key={uc.id} href={`/use-cases/${uc.id}`} className="card card-hover p-4">
            <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              {USE_CASE_ICONS[uc.icon] ?? <CompassIcon size={22} />}
            </span>
            <span className="block text-base font-extrabold text-[var(--text)]">{uc.title}</span>
            <span className="mt-1 block text-sm text-[var(--muted)] line-clamp-2">{uc.blurb}</span>
            <span className="mt-3 block text-xs font-extrabold uppercase tracking-wider text-[var(--faint)]">{uc.sites.length} sites →</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
