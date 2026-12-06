import Link from "next/link";
import { notFound } from "next/navigation";
import { sections, sectionById, codingSites, novelGroups, aiGroups, ADULT_SECTION_ID } from "../../../lib/catalog";
import { AdultGate } from "../../../components/AdultGate";
import { AdultCategoryContent } from "../../../components/AdultContent";
import { CategoryContent } from "../../../components/CategoryContent";
import { BotIcon, FilmIcon, MusicIcon, BookIcon, GameIcon, GridIcon, NewsIcon, GradIcon, GlobeIcon, TrendIcon, SparkleIcon, CodeIcon, LockIcon, CompassIcon } from "../../../components/Icons";

export function generateStaticParams() {
  return [...sections.map((s) => ({ id: s.id })), { id: "coding" }];
}

const SECTION_ICONS: Record<string, React.ReactNode> = {
  ai: <BotIcon size={28} />, movies: <FilmIcon size={28} />, music: <MusicIcon size={28} />,
  anime: <BookIcon size={28} />, books: <BookIcon size={28} />, novels: <BookIcon size={28} />,
  manga: <BookIcon size={28} />, manhwa: <BookIcon size={28} />, manhua: <BookIcon size={28} />,
  games: <GameIcon size={28} />, software: <GridIcon size={28} />, news: <NewsIcon size={28} />,
  learn: <GradIcon size={28} />, shopping: <GridIcon size={28} />, sports: <TrendIcon size={28} />,
  food: <CompassIcon size={28} />, travel: <GlobeIcon size={28} />, jobs: <TrendIcon size={28} />,
  images: <SparkleIcon size={28} />, downloads: <CompassIcon size={28} />, adult: <LockIcon size={28} />,
};

export default async function CategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (id === ADULT_SECTION_ID) {
    return (
      <div className="space-y-6 pt-6">
        <Link href="/" className="text-sm text-[var(--muted)] hover:text-[var(--text)]">← Home</Link>
        <div className="flex items-start gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <LockIcon size={28} />
          </span>
          <div>
            <h1 className="font-display text-3xl font-black text-[var(--text)]">Adults Only</h1>
            <p className="mt-1 max-w-2xl text-[var(--muted)]">18+ only — one corner of the hub, not the whole thing.</p>
          </div>
        </div>
        <AdultGate>
          <AdultCategoryContent />
        </AdultGate>
      </div>
    );
  }

  if (id === "coding") {
    return (
      <CategoryContent
        title="Coding"
        blurb="A curated collection for developers — chat and code assistants, learning platforms, and dev tools, drawn only from the NexLume catalog."
        icon={<CodeIcon size={28} />}
        rollHref="/discover?section=coding"
        rollLabel="Roll in Coding"
        total={codingSites.length}
        sites={codingSites}
      />
    );
  }

  if (id === "novels") {
    const groups = novelGroups();
    const all = groups.flatMap((g) => g.sites);
    return (
      <CategoryContent
        title="Novels"
        blurb="Web novels, light novels, fanfiction, books and audiobooks — five shelves, one section. Each site appears on one shelf only."
        icon={<BookIcon size={28} />}
        rollHref="/discover?section=novels"
        rollLabel="Roll in Novels"
        total={all.length}
        sites={all}
        groups={groups.map((g) => ({ title: g.title, sites: g.sites, emptyNote: g.emptyNote }))}
      />
    );
  }

  const section = sectionById.get(id);
  if (!section) notFound();

  // AI Tools is grouped by job into 8 fixed groups.
  const groups = id === "ai"
    ? aiGroups(false).map((g) => ({ title: g.title, blurb: g.blurb, sites: g.sites }))
    : undefined;

  return (
    <CategoryContent
      title={section.title}
      blurb={section.blurb}
      icon={SECTION_ICONS[id] ?? <CompassIcon size={28} />}
      rollHref={`/discover?section=${section.id}`}
      rollLabel={`Roll in ${section.title}`}
      total={section.sites.length}
      sites={section.sites}
      groups={groups}
    />
  );
}
