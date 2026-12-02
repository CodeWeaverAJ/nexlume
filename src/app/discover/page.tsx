"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLang } from "../../components/LangProvider";
import { SiteCard, type SiteLite } from "../../components/SiteCard";
import { DiceIcon } from "../../components/Icons";
import { isAdultUnlocked } from "../../lib/store";

type SectionMeta = { id: string; title: string; count: number };

function DiscoverInner() {
  const { t } = useLang();
  const params = useSearchParams();
  const [sections, setSections] = useState<SectionMeta[]>([]);
  const [pick, setPick] = useState<SiteLite | null>(null);
  const [rolling, setRolling] = useState(false);
  const [rollingSection, setRollingSection] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/catalog?adultUnlocked=${isAdultUnlocked() ? 1 : 0}`)
      .then((r) => r.json())
      .then((d) => setSections((d.sections ?? []).filter((s: SectionMeta) => s.id !== "adult")))
      .catch(() => {});
  }, []);

  async function roll(sectionId?: string) {
    setRolling(true);
    if (sectionId) setRollingSection(sectionId);
    try {
      const url = `/api/catalog?random=${sectionId ?? "all"}&adultUnlocked=${isAdultUnlocked() ? 1 : 0}`;
      const d = await (await fetch(url)).json();
      setPick(d.sites?.[0] ?? null);
    } catch { setPick(null); }
    setRolling(false);
    setRollingSection(null);
  }

  // Deep link (?section=ai) rolls once after mount; the fetch resolves async.
  useEffect(() => {
    const s = params.get("section");
    if (!s) return;
    fetch(`/api/catalog?random=${encodeURIComponent(s)}&adultUnlocked=${isAdultUnlocked() ? 1 : 0}`)
      .then((r) => r.json())
      .then((d) => setPick(d.sites?.[0] ?? null))
      .catch(() => setPick(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-10 pt-6">
      <div className="text-center">
        <h1 className="text-3xl font-black text-[var(--text)]">{t("discover")}</h1>
        <p className="mx-auto mt-2 max-w-xl text-[var(--muted)]">Roll the dice and let NexLume pick a site for you — from the whole catalog, or from one section.</p>
      </div>

      <div className="card mx-auto max-w-xl p-8 text-center">
        <button type="button" onClick={() => roll()} disabled={rolling} aria-label={t("surpriseMe")}
          className="mx-auto flex h-24 w-24 items-center justify-center rounded-3xl bg-[var(--accent)] text-white shadow-lg shadow-violet-500/30 transition hover:scale-105 disabled:opacity-50">
          <DiceIcon size={44} />
        </button>
        <p className="mt-4 font-bold text-[var(--text)]">{rolling ? "Rolling…" : t("surpriseMe")}</p>
        {pick && !rolling && (
          <div className="mt-6 text-left"><SiteCard site={pick} /></div>
        )}
      </div>

      <div>
        <h2 className="mb-4 text-xl font-bold text-[var(--text)]">Roll in a section</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {sections.map((s) => (
            <button key={s.id} type="button" onClick={() => roll(s.id)} disabled={rolling}
              className="card flex items-center justify-between gap-2 p-4 text-left disabled:opacity-50">
              <span>
                <span className="block font-semibold text-[var(--text)]">{s.title}</span>
                <span className="text-xs text-[var(--muted)]">{s.count} sites</span>
              </span>
              <DiceIcon size={18} className="shrink-0 text-[var(--accent)]" />
            </button>
          ))}
        </div>
        {rollingSection && <p className="mt-3 text-sm text-[var(--muted)]">Rolling in {sections.find((s) => s.id === rollingSection)?.title ?? rollingSection}…</p>}
      </div>
    </div>
  );
}

export default function DiscoverPage() {
  return (
    <Suspense fallback={<p className="pt-6 text-sm text-[var(--muted)]">Loading…</p>}>
      <DiscoverInner />
    </Suspense>
  );
}
