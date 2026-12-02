"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLang } from "../../components/LangProvider";
import { SiteGrid, type SiteLite } from "../../components/SiteCard";
import { isAdultUnlocked } from "../../lib/store";

function SearchInner() {
  const { t } = useLang();
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  const [sites, setSites] = useState<SiteLite[] | null>(null);
  const [freeOnly, setFreeOnly] = useState(false);
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState<"relevance" | "az" | "newest">("relevance");
  const [sections, setSections] = useState<{ id: string; title: string }[]>([]);

  useEffect(() => {
    fetch(`/api/catalog?q=${encodeURIComponent(q)}&adultUnlocked=${isAdultUnlocked() ? 1 : 0}`)
      .then((r) => r.json())
      .then((d) => { setSites(d.sites ?? []); setSections(d.sections ?? []); })
      .catch(() => setSites([]));
  }, [q]);

  let shown = sites ?? [];
  if (freeOnly) shown = shown.filter((s) => s.free);
  if (category !== "all") shown = shown.filter((s) => s.sectionId === category);
  if (sort === "az") shown = [...shown].sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "newest") shown = [...shown].reverse();

  return (
    <div className="space-y-6 pt-6">
      <h1 className="text-2xl font-black text-[var(--text)]">
        {t("resultsFor")} “{q}” {sites !== null && <span className="text-base font-normal text-[var(--muted)]">({shown.length})</span>}
      </h1>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-full border border-[var(--border)] p-1" role="group" aria-label="Free filter">
          <button type="button" onClick={() => setFreeOnly(false)} className={`rounded-full px-3 py-1.5 text-sm ${!freeOnly ? "bg-[var(--accent)] text-white" : "text-[var(--muted)]"}`}>{t("all")}</button>
          <button type="button" onClick={() => setFreeOnly(true)} className={`rounded-full px-3 py-1.5 text-sm ${freeOnly ? "bg-[var(--accent)] text-white" : "text-[var(--muted)]"}`}>{t("free")}</button>
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label={t("categories")}
          className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text)]">
          <option value="all">{t("all")} {t("categories")}</option>
          {sections.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value as never)} aria-label="Sort"
          className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text)]">
          <option value="relevance">Relevance</option>
          <option value="az">{t("az")}</option>
          <option value="newest">{t("newest")}</option>
        </select>
      </div>
      {sites === null && <p className="text-sm text-[var(--muted)]">Searching…</p>}
      {sites !== null && shown.length === 0 && <p className="text-sm text-[var(--muted)]">{t("noResults")}</p>}
      {shown.length > 0 && <SiteGrid sites={shown} />}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<p className="pt-6 text-sm text-[var(--muted)]">Searching…</p>}>
      <SearchInner />
    </Suspense>
  );
}
