"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useLang } from "./LangProvider";
import { SearchIcon, TrashIcon, XIcon } from "./Icons";
import { getRecentSearches, pushRecentSearch, removeRecentSearch, clearRecentSearches } from "../lib/store";

/* Canonical rotating placeholders, 2600ms. */
const PLACEHOLDERS = [
  "Search anything across NexLume…",
  "Try free horror manga…",
  "Try AI that makes videos…",
  "Try live cricket scores…",
  "Try learn Python for free…",
  "Try trending anime…",
];

type Dot = { x: number; y: number; s: number; c: string };

export function HeroSearch() {
  const { t } = useLang();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [ph, setPh] = useState(0);
  const [category, setCategory] = useState("all");
  const [sections, setSections] = useState<{ id: string; title: string }[]>([]);
  const [recent, setRecent] = useState<string[]>(() => typeof window === "undefined" ? [] : getRecentSearches());
  const [burst, setBurst] = useState<Dot[] | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const id = setInterval(() => setPh((p) => (p + 1) % PLACEHOLDERS.length), 2600);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    fetch("/api/catalog")
      .then((r) => r.json())
      .then((d) => setSections(d.sections ?? []))
      .catch(() => {});
  }, []);

  function go(query: string) {
    const query2 = query.trim();
    if (!query2 && category === "all") return;
    if (query2) pushRecentSearch(query2);
    // Particle-vanish burst (750ms): the search text dissolves into dots.
    const dots: Dot[] = Array.from({ length: 24 }, () => {
      const a = Math.random() * Math.PI * 2;
      const d = 40 + Math.random() * 70;
      return { x: Math.cos(a) * d, y: Math.sin(a) * d - 20, s: 3 + Math.random() * 5, c: Math.random() > 0.5 ? "#8b5cf6" : "#22d3ee" };
    });
    setBurst(dots);
    const target = query2
      ? `/search?q=${encodeURIComponent(query2)}${category !== "all" ? `&section=${encodeURIComponent(category)}` : ""}`
      : `/category/${encodeURIComponent(category)}`;
    setTimeout(() => router.push(target), 180);
    setTimeout(() => setBurst(null), 800);
  }

  return (
    <div className="relative w-full max-w-[750px]">
      {/* Search card: rounded-2xl, surface bg, violet glow ring on focus. */}
      <form ref={formRef} onSubmit={(e) => { e.preventDefault(); go(q); }}
        className="flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-[0_1px_2px_rgb(4_2_12/0.5),0_10px_28px_-14px_rgb(4_2_12/0.75)] focus-within:border-[var(--accent)] focus-within:shadow-[0_0_0_3px_rgb(139_92_246/0.16)]">
        <SearchIcon size={19} className="shrink-0 text-[var(--muted)]" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={PLACEHOLDERS[ph]}
          aria-label={t("search")} className="min-w-0 flex-1 bg-transparent text-[var(--text)] outline-none placeholder:text-[var(--muted)] min-h-[48px] sm:min-h-[56px]" />
        <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label={t("categories")}
          className="hidden max-w-[11rem] shrink-0 truncate rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2 py-2 text-sm text-[var(--text)] sm:block">
          <option value="all">All categories</option>
          {sections.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
        </select>
        <button type="submit" className="btn-primary shrink-0 px-4 py-2.5 text-sm sm:px-5">{t("search")}</button>
      </form>
      {burst && (
        <div className="pointer-events-none absolute inset-0 overflow-visible" aria-hidden="true">
          {burst.map((d, i) => (
            <span key={i} className="absolute left-1/2 top-1/2 rounded-full"
              style={{ width: d.s, height: d.s, background: d.c, animation: `particleBurst 750ms ease-out forwards`, ["--dx" as string]: `${d.x}px`, ["--dy" as string]: `${d.y}px` }} />
          ))}
        </div>
      )}
      {/* Canonical popular row. */}
      <p className="mt-3 text-center text-sm text-[var(--muted)]">
        Popular: AI · Gaming · Design · Coding&nbsp;&nbsp;|&nbsp;&nbsp;
        <Link href="/nyra" className="font-semibold text-[var(--lavender)] hover:underline">Meet NYRA -&gt;</Link>
      </p>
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
      <style>{`@keyframes particleBurst { from { transform: translate(-50%, -50%) scale(1); opacity: 1; } to { transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(0); opacity: 0; } }`}</style>
    </div>
  );
}
