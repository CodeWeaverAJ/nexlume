import Link from "next/link";
import { notFound } from "next/navigation";
import { sections, sectionById, codingSites, novelGroups, ADULT_SECTION_ID } from "../../../lib/catalog";
import { SiteGrid } from "../../../components/SiteCard";
import { AdultGate } from "../../../components/AdultGate";
import { AdultCategoryContent } from "../../../components/AdultContent";
import { DiceIcon } from "../../../components/Icons";

export function generateStaticParams() {
  return [...sections.map((s) => ({ id: s.id })), { id: "coding" }];
}

export default async function CategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (id === ADULT_SECTION_ID) {
    return (
      <div className="space-y-6 pt-6">
        <Link href="/" className="text-sm text-[var(--muted)] hover:text-[var(--text)]">← Back</Link>
        <h1 className="text-3xl font-black text-[var(--text)]">Adults Only</h1>
        <AdultGate>
          <AdultCategoryContent />
        </AdultGate>
      </div>
    );
  }

  if (id === "coding") {
    return (
      <div className="space-y-6 pt-6">
        <Link href="/" className="text-sm text-[var(--muted)] hover:text-[var(--text)]">← Back</Link>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-[var(--text)]">Coding</h1>
            <p className="mt-2 max-w-2xl text-[var(--muted)]">
              A curated collection for developers — chat and code assistants, learning platforms, and dev tools, drawn only from the NexLume catalog.
            </p>
            <p className="mt-1 text-xs text-[var(--muted)]">{`${codingSites.length} sites`}</p>
          </div>
          <Link href="/discover?section=coding" className="btn-ghost px-4 py-2 text-sm">
            <DiceIcon size={15} /> Roll in Coding
          </Link>
        </div>
        <SiteGrid sites={codingSites} />
      </div>
    );
  }

  if (id === "novels") {
    const groups = novelGroups();
    return (
      <div className="space-y-10 pt-6">
        <Link href="/" className="text-sm text-[var(--muted)] hover:text-[var(--text)]">← Back</Link>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-[var(--text)]">Novels</h1>
            <p className="mt-2 max-w-2xl text-[var(--muted)]">Webnovels, light novels, fanfiction, books and audiobooks — five shelves, one section. Each site appears on one shelf only.</p>
          </div>
          <Link href="/discover?section=novels" className="btn-ghost px-4 py-2 text-sm">
            <DiceIcon size={15} /> Roll in Novels
          </Link>
        </div>
        {groups.map((g) => (
          <section key={g.title}>
            <h2 className="mb-4 text-xl font-bold text-[var(--text)]">{g.title}</h2>
            {g.sites.length > 0 ? (
              <SiteGrid sites={g.sites} />
            ) : (
              <p className="text-sm text-[var(--muted)]">{g.emptyNote}</p>
            )}
          </section>
        ))}
      </div>
    );
  }

  const section = sectionById.get(id);
  if (!section) notFound();
  return (
    <div className="space-y-6 pt-6">
      <Link href="/" className="text-sm text-[var(--muted)] hover:text-[var(--text)]">← Back</Link>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-[var(--text)]">{section.title}</h1>
          <p className="mt-2 max-w-2xl text-[var(--muted)]">{section.blurb}</p>
          <p className="mt-1 text-xs text-[var(--muted)]">{`${section.sites.length} sites`}</p>
        </div>
        <Link href={`/discover?section=${section.id}`} className="btn-ghost px-4 py-2 text-sm">
          <DiceIcon size={15} /> Roll in {section.title}
        </Link>
      </div>
      <SiteGrid sites={section.sites} />
    </div>
  );
}
