"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "./LangProvider";
import { SearchIcon, TrashIcon, XIcon } from "./Icons";
import { getRecentSearches, pushRecentSearch, removeRecentSearch, clearRecentSearches } from "../lib/store";

const PLACEHOLDERS = ["free coding websites", "best manga sites", "free AI chat tools", "watch movies online", "learn a new language", "free novels to read"];

export function HeroSearch() {
  const { t } = useLang();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [ph, setPh] = useState(0);
  const [recent, setRecent] = useState<string[]>(() => typeof window === "undefined" ? [] : getRecentSearches());
  useEffect(() => {
    const id = setInterval(() => setPh((p) => (p + 1) % PLACEHOLDERS.length), 3000);
    return () => clearInterval(id);
  }, []);
  function go(query: string) {
    const query2 = query.trim();
    if (!query2) return;
    pushRecentSearch(query2);
    router.push(`/search?q=${encodeURIComponent(query2)}`);
  }
  return (
    <div className="w-full max-w-2xl">
      <form onSubmit={(e) => { e.preventDefault(); go(q); }} className="flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] p-1.5 pl-4 focus-within:border-[var(--accent)]">
        <SearchIcon size={19} className="shrink-0 text-[var(--muted)]" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("searchPlaceholder")}
          aria-label={t("search")} className="min-w-0 flex-1 bg-transparent text-[var(--text)] outline-none placeholder:text-[var(--muted)]" />
        <button type="submit" className="btn-primary shrink-0 px-4 py-2 text-sm">{t("search")}</button>
      </form>
      <p className="mt-2 text-center text-xs text-[var(--muted)]">Try: “{PLACEHOLDERS[ph]}”</p>
      {recent.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          {recent.map((r) => (
            <span key={r} className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] py-1 pl-3 pr-1 text-xs text-[var(--muted)]">
              <button type="button" onClick={() => go(r)} className="hover:text-[var(--text)]">{r}</button>
              <button type="button" aria-label={`Delete recent search ${r}`} onClick={() => { removeRecentSearch(r); setRecent(getRecentSearches()); }} className="rounded-full p-0.5 hover:text-[var(--text)]"><XIcon size={12} /></button>
            </span>
          ))}
          <button type="button" onClick={() => { clearRecentSearches(); setRecent([]); }} className="inline-flex items-center gap-1 text-xs text-[var(--muted)] hover:text-[var(--text)]">
            <TrashIcon size={13} /> Clear all
          </button>
        </div>
      )}
    </div>
  );
}
