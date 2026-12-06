import { NextRequest, NextResponse } from "next/server";
import { publicSections, visibleSites, searchSites, sectionById, codingSites } from "../../../lib/catalog";

export const runtime = "nodejs";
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
  // Coding is a curated collection, not a catalog section — expose it like one
  // so dice, search filters and menus can use it.
  sectionsMeta.push({ id: "coding", title: "Coding", count: codingSites.length });
  // The adult section meta (title only, no site names) so the UI can show a locked card.
  if (!adultUnlocked) sectionsMeta.push({ id: "adult", title: "Adults Only", count: 29 });

  const q = sp.get("q");
  const section = sp.get("section");
  const slugs = sp.get("slugs");
  const random = sp.get("random");
  const freeOnly = sp.get("free") === "1";

  let sites = pool;
  if (q) sites = searchSites(q, adultUnlocked, 100);
  if (section) {
    if (section === "coding") {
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
    if (rpool.length === 0) return NextResponse.json({ sites: [], sections: sectionsMeta });
    const pick = rpool[Math.floor(Math.random() * rpool.length)];
    return NextResponse.json({ sites: [pick], sections: sectionsMeta });
  }
  return NextResponse.json({ sites, sections: sectionsMeta });
}
