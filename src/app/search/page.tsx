"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useLang } from "../../components/LangProvider";
import { SiteGrid, type SiteLite } from "../../components/SiteCard";
import { SearchIcon } from "../../components/Icons";
import { isAdultUnlocked, pushRecentSearch } from "../../lib/store";

const isCodingSite = (s: SiteLite) =>
  s.tags.some((t) => /code|coding/i.test(t)) || s.name === "GitHub" || s.name === "Hugging Face";

function SearchInner() {
  const { t } = useLang();
  const router = useRouter();
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  const [input, setInput] = useState(q);
  const [sites, setSites] = useState<SiteLite[] | null>(null);
  const [freeOnly, setFreeOnly] = useState(false);
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState<"relevance" | "az" | "newest">("relevance");
  const [sections, setSections] = useState<{ id: string; title: string }[]>([]);

  useEffect(() => { setInput(q); }, [q]);

  useEffect(() => {
    // Every search counts as a recent search — not only ones typed in the
    // hero box (popular links and direct /search?q= links count too).
    if (q.trim()) pushRecentSearch(q.trim());
    fetch(`/api/catalog?q=${encodeURIComponent(q)}&adultUnlocked=${isAdultUnlocked() ? 1 : 0}`)
      .then((r) => r.json())
      .then((d) => { setSites(d.sites ?? []); setSections(d.sections ?? []); })
      .catch(() => setSites([]));
  }, [q]);

  let shown = sites ?? [];
  if (freeOnly) shown = shown.filter((s) => s.free);
  if (category !== "all") shown = shown.filter((s) => (category === "coding" ? isCodingSite(s) : s.sectionId === category));
  if (sort === "az") shown = [...shown].sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "newest") shown = [...shown].reverse();

  function go(query: string) {
    const query2 = query.trim();
    if (!query2) return;
    pushRecentSearch(query2);
    router.push(`/search?q=${encodeURIComponent(query2)}`);
  }

  return (
    <div className="space-y-6 pt-6">
      <h1 className="text-2xl font-black text-[var(--text)]">
        {t("resultsFor")} “{q}” {sites !== null && <span className="text-base font-normal text-[var(--muted)]">({shown.length})</span>}
      </h1>
      {/* Search box on the results page, so a search can be refined here. */}
      <form onSubmit={(e) => { e.preventDefault(); go(input); }} className="flex w-full max-w-2xl items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] p-1.5 pl-4 focus-within:border-[var(--accent)]">
        <SearchIcon size={19} className="shrink-0 text-[var(--muted)]" />
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={t("searchPlaceholder")}
          aria-label={t("search")} className="min-w-0 flex-1 bg-transparent text-[var(--text)] outline-none placeholder:text-[var(--muted)]" />
        <button type="submit" className="btn-primary shrink-0 px-4 py-2 text-sm">{t("search")}</button>
      </form>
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
