import { Suspense } from "react";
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
  // Canonical unknown-site fallback: a plain page with only this line.
  if (!site) {
    return (
      <div className="space-y-6 pt-6">
        <Link href="/" className="text-sm text-[var(--muted)] hover:text-[var(--text)]">← Home</Link>
        <p className="text-[var(--muted)]">That site is no longer in the hub.</p>
      </div>
    );
  }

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
  const sectionTitle = sectionById.get(site.sectionId)?.title ?? site.sectionId;
  return (
    <Suspense fallback={<p className="pt-6 text-sm text-[var(--muted)]">Loading…</p>}>
      <SiteDetailBody site={site} related={related} sectionTitle={sectionTitle} />
    </Suspense>
  );
}
