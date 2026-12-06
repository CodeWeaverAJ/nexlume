"use client";
import { useEffect, useState } from "react";
import { SiteGrid, type SiteLite } from "./SiteCard";
import { SiteDetailBody } from "./SiteDetailBody";

/** Fetches adult sites from the API only after the visit is unlocked.
 *  Adult names/URLs never ship in the page payload while locked. */
export function AdultCategoryContent() {
  const [sites, setSites] = useState<SiteLite[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    fetch("/api/catalog?section=adult&adultUnlocked=1")
      .then((r) => r.json())
      .then((d) => setSites(d.sites ?? []))
      .catch(() => setError(true));
  }, []);
  if (error) return <p className="text-sm text-[var(--muted)]">Could not load this section. Try again.</p>;
  if (!sites) return <p className="text-sm text-[var(--muted)]">Loading…</p>;
  return <SiteGrid sites={sites} />;
}

export function AdultSiteContent({ slug }: { slug: string }) {
  const [site, setSite] = useState<SiteLite | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    fetch(`/api/catalog?slugs=${encodeURIComponent(slug)}&adultUnlocked=1`)
      .then((r) => r.json())
      .then((d) => setSite(d.sites?.[0] ?? null))
      .catch(() => setError(true));
  }, [slug]);
  if (error) return <p className="text-sm text-[var(--muted)]">Could not load this site. Try again.</p>;
  if (!site) return <p className="text-sm text-[var(--muted)]">Loading…</p>;
  return <AdultSiteDetail site={site} />;
}

function AdultSiteDetail({ site }: { site: SiteLite }) {
  return <SiteDetailBody site={site} related={[]} sectionTitle="Adults Only" />;
}

