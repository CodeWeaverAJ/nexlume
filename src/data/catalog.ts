// NexLume catalog — extracted 2026-12-02 from the live find-hub-live artifact
// via its published getcatalog action. 237 real sites, 25 sections. Do not invent entries.
import catalogJson from "./catalog.json";

export type Site = {
  slug: string; name: string; home: string; fresh: string; search: string;
  desc: string; dailyWhy?: string; tags: string[]; free: boolean; badge: string; badgeText: string;
  init: string; sectionId: string;
  /** GitHub repo "owner/name" for Free Repos cards — shows a live star count. */
  github?: string;
  /** Stored star count (fetched live 7 Dec 2026) — fallback when the live fetch fails. */
  stars?: number;
  /** Date the site was added (YYYY-MM-DD) — drives the Recently Added order. */
  added?: string;
};
export type Section = { id: string; title: string; blurb: string; sites: Site[] };
export type Group = { title: string; names: string[] };

export const catalog = catalogJson as unknown as { sections: Section[]; groups: Record<string, Group[]>; totalSites: number };
export const sections: Section[] = catalog.sections;
export const totalSites = catalog.totalSites;
export const allSites: Site[] = sections.flatMap((s) => s.sites);
export const siteBySlug = new Map(allSites.map((s) => [s.slug, s]));
export const siteByName = new Map(allSites.map((s) => [s.name, s]));
export const sectionById = new Map(sections.map((s) => [s.id, s]));

// Coding is a curated collection drawn ONLY from the real catalog:
// sites tagged Code/Coding, plus GitHub and Hugging Face (dev tools).
export const codingSites: Site[] = allSites.filter(
  (s) =>
    s.tags.some((t) => /code|coding/i.test(t)) ||
    s.name === "GitHub" ||
    s.name === "Hugging Face",
);
