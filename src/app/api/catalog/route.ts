import { NextRequest, NextResponse } from "next/server";
import { publicSections, visibleSites, searchSites, sectionById, codingSites, dailySite, sectionGroups } from "../../../lib/catalog";

// Perf (8 Dec 2026 — AJ: site lags): edge runtime, not Node. This route
// is pure data (catalog.json + URL parsing, no Node APIs), but the Node
// runtime made every call pay a ~1s cold start on Workers — and the
// Cache-Control header alone did not get edge hits, so repeat calls
// stayed slow. Edge starts in milliseconds.
export const runtime = "edge";
export const dynamic = "force-dynamic";

/**
 * GET /api/catalog — the ONLY way client code reads catalog data.
 * Adult entries are filtered server-side unless ?adultUnlocked=1.
 * Params: q (search), section, slugs (comma list), random (section id or "all").
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const adultUnlocked = sp.get("adultUnlocked") === "1";
  const pool = visibleSites(adultUnlocked);

  const sectionsMeta = publicSections(adultUnlocked).map((s) => ({ id: s.id, title: s.title, count: s.sites.length }));
  // Parent groups for the header menu drill-down and group pages.
  const groupsMeta = sectionGroups(adultUnlocked);
  // Coding is a curated collection, not a catalog section — expose it like one
  // so dice, search filters and menus can use it. It sits right after AI
  // Tools: learning first is the display order (SECTION_ORDER in lib/catalog).
  const aiIdx = sectionsMeta.findIndex((s) => s.id === "ai");
  sectionsMeta.splice(aiIdx >= 0 ? aiIdx + 1 : 0, 0, { id: "coding", title: "Coding", count: codingSites.length });
  // The adult section meta (title only, no site names) so the UI can show a locked card.
  if (!adultUnlocked) sectionsMeta.push({ id: "adult", title: "Adults Only", count: 29 });

  // Perf (8 Dec 2026 — AJ: site lags): the catalog data is static, but
  // every response was force-dynamic with no cache headers, so each
  // /api/catalog call cost ~1s TTFB on Workers and the home page fired
  // it 3x on load (search, dice, footer) for meta it could have got
  // in 2KB. Responses are now edge-cached for 1h (stale-while-
  // revalidate a day) — the URL carries adultUnlocked/q/section, so
  // each variant caches separately. Random picks are never cached.
  const cacheable = (data: unknown) =>
    NextResponse.json(data, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });

  // ?meta=1 — sections + groups only (~2KB): for the header menu, the
  // search category list, the dice section names and the footer count.
  // Those components used to download the whole 237-site catalog.
  if (sp.get("meta") === "1") {
    return cacheable({ sections: sectionsMeta, groups: groupsMeta });
  }

  const q = sp.get("q");
  const section = sp.get("section");
  const slugs = sp.get("slugs");
  const random = sp.get("random");
  const daily = sp.get("daily");
  const freeOnly = sp.get("free") === "1";

  // Daily Discovery pick for one date: { site, sectionTitle, dayNumber, poolSize }.
  if (daily) {
    const d = dailySite(daily, adultUnlocked, freeOnly);
    const sectionTitle = sectionById.get(d.site.sectionId)?.title ?? d.site.sectionId;
    return cacheable({ site: d.site, sectionTitle, dayNumber: d.dayNumber, poolSize: d.poolSize, sections: sectionsMeta, groups: groupsMeta });
  }

  let sites = pool;
  if (q) sites = searchSites(q, adultUnlocked, 100);
  if (section) {
    // q + section together: the search is narrowed to that section
    // (previously the section silently replaced the search results).
    if (q) {
      sites = sites.filter((s) => (section === "coding"
        ? s.tags.some((t) => /code|coding/i.test(t)) || s.name === "GitHub" || s.name === "Hugging Face"
        : s.sectionId === section));
    } else if (section === "coding") {
      sites = codingSites.filter((s) => adultUnlocked || s.sectionId !== "adult");
    } else {
      const sec = adultUnlocked || section !== "adult" ? sectionById.get(section) : undefined;
      sites = sec ? sec.sites.filter((s) => adultUnlocked || s.sectionId !== "adult") : [];
    }
  }
  if (slugs) {
    const wanted = new Set(slugs.split(",").map((s) => s.trim()).filter(Boolean));
    sites = pool.filter((s) => wanted.has(s.slug));
    // Preserve the requested order.
    const order = slugs.split(",").map((s) => s.trim());
    sites.sort((a, b) => order.indexOf(a.slug) - order.indexOf(b.slug));
  }
  if (random) {
    let rpool = random === "all" ? pool : random === "coding" ? codingSites : pool.filter((s) => s.sectionId === random);
    if (freeOnly) rpool = rpool.filter((s) => s.free);
    if (rpool.length === 0) return cacheable({ sites: [], sections: sectionsMeta, groups: groupsMeta });
    const pick = rpool[Math.floor(Math.random() * rpool.length)];
    // Random pick: never cached — a cached roll would land on the same site.
    return NextResponse.json({ sites: [pick], sections: sectionsMeta, groups: groupsMeta });
  }
  return cacheable({ sites, sections: sectionsMeta, groups: groupsMeta });
}
