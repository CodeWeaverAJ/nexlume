import { notFound } from "next/navigation";
import { allSites, siteBySlug, sectionById, ADULT_SECTION_ID } from "../../../lib/catalog";
import { SiteDetailBody } from "../../../components/SiteDetailBody";
import { AdultGate } from "../../../components/AdultGate";
import { AdultSiteContent } from "../../../components/AdultContent";
import Link from "next/link";

export function generateStaticParams() {
  return allSites.map((s) => ({ slug: s.slug }));
}

export default async function WebsitePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const site = siteBySlug.get(slug);
  if (!site) notFound();

  if (site.sectionId === ADULT_SECTION_ID) {
    // Locked: no adult name, description or URL is rendered by the server.
    return (
      <div className="space-y-6 pt-6">
        <Link href="/category/adult" className="text-sm text-[var(--muted)] hover:text-[var(--text)]">← Back to Adults Only</Link>
        <h1 className="text-3xl font-black text-[var(--text)]">Adults Only — 18+</h1>
        <AdultGate>
          <AdultSiteContent slug={slug} />
        </AdultGate>
      </div>
    );
  }

  const related = (sectionById.get(site.sectionId)?.sites ?? [])
    .filter((s) => s.slug !== site.slug)
    .slice(0, 6);
  return <SiteDetailBody site={site} related={related} />;
}
