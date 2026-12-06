"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useLang } from "../../components/LangProvider";
import { SiteCard, type SiteLite } from "../../components/SiteCard";
import { DiceIcon } from "../../components/Icons";
import { isAdultUnlocked } from "../../lib/store";

type SectionMeta = { id: string; title: string; count: number };

function DiscoverInner() {
  const { t } = useLang();
  const router = useRouter();
  const params = useSearchParams();
  // The section from the URL (?section=ai) is the active section: the big
  // dice rolls inside it, not across the whole catalog.
  const activeSection = params.get("section") ?? undefined;
  const [sections, setSections] = useState<SectionMeta[]>([]);
  const [pick, setPick] = useState<SiteLite | null>(null);
  const [rolling, setRolling] = useState(false);
  const [rollingSection, setRollingSection] = useState<string | null>(null);
  const [rollCount, setRollCount] = useState(0);
  const [lastRoll, setLastRoll] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/catalog?adultUnlocked=${isAdultUnlocked() ? 1 : 0}`)
      .then((r) => r.json())
      .then((d) => setSections((d.sections ?? []).filter((s: SectionMeta) => s.id !== "adult")))
      .catch(() => {});
  }, []);

  function sectionTitle(id?: string): string {
    if (!id) return "the whole catalog";
    return sections.find((s) => s.id === id)?.title ?? id;
  }

  async function roll(sectionId?: string) {
    // Default to the section in the URL, so /discover?section=ai never
    // rolls a Wallpapers site while the URL still says AI.
    const target = sectionId ?? activeSection;
    setRolling(true);
    if (target) setRollingSection(target);
    try {
      const url = `/api/catalog?random=${target ?? "all"}&adultUnlocked=${isAdultUnlocked() ? 1 : 0}`;
      const d = await (await fetch(url)).json();
      const site = d.sites?.[0] as SiteLite | undefined;
      setPick(site ?? null);
      setRollCount((c) => c + 1);
      setLastRoll(site ? `Rolled ${site.name} — from ${sectionTitle(target)}` : null);
    } catch { setPick(null); setLastRoll(null); }
    setRolling(false);
    setRollingSection(null);
  }

  // Deep link (?section=ai) rolls once after mount; the fetch resolves async.
  useEffect(() => {
    const s = params.get("section");
    if (!s) return;
    fetch(`/api/catalog?random=${encodeURIComponent(s)}&adultUnlocked=${isAdultUnlocked() ? 1 : 0}`)
      .then((r) => r.json())
      .then((d) => {
        const site = d.sites?.[0] as SiteLite | undefined;
        setPick(site ?? null);
        if (site) setLastRoll(`Rolled ${site.name} — from ${s}`);
      })
      .catch(() => setPick(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-10 pt-6">
      <div className="text-center">
        <h1 className="text-3xl font-black text-[var(--text)]">{t("discover")}</h1>
        <p className="mx-auto mt-2 max-w-xl text-[var(--muted)]">Roll the dice and let NexLume pick a site for you — from the whole catalog, or from one section.</p>
        {activeSection && (
          <p className="mt-2 text-sm font-semibold text-[var(--accent)]">
            Rolling in {sectionTitle(activeSection)} — <button type="button" onClick={() => router.push("/discover")} className="underline">roll from everything instead</button>
          </p>
        )}
      </div>

      <div className="card mx-auto max-w-xl p-8 text-center">
        <button type="button" onClick={() => roll()} disabled={rolling} aria-label={t("surpriseMe")}
          className={`mx-auto flex h-24 w-24 items-center justify-center rounded-3xl bg-[var(--accent)] text-white shadow-lg shadow-violet-500/30 transition hover:scale-105 disabled:opacity-50 ${rolling ? "animate-bounce" : ""}`}>
          <DiceIcon size={44} />
        </button>
        <p className="mt-4 font-bold text-[var(--text)]">{rolling ? "Rolling…" : t("surpriseMe")}</p>
        {/* Visible feedback on every roll, so a roll that picks the same
          * site twice in a row still clearly happened. */}
        {lastRoll && !rolling && <p className="mt-2 text-sm text-[var(--muted)]" aria-live="polite">{lastRoll}{rollCount > 1 ? ` · roll #${rollCount}` : ""}</p>}
        {pick && !rolling && (
          <div className="mt-6 text-left"><SiteCard site={pick} /></div>
        )}
      </div>

      <div>
        <h2 className="mb-4 text-xl font-bold text-[var(--text)]">Roll in a section</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {sections.map((s) => (
            <button key={s.id} type="button" onClick={() => { router.push(`/discover?section=${s.id}`); roll(s.id); }} disabled={rolling}
              className={`card flex items-center justify-between gap-2 p-4 text-left disabled:opacity-50 ${activeSection === s.id ? "border-[var(--accent)]" : ""}`}>
              <span>
                <span className="block font-semibold text-[var(--text)]">{s.title}</span>
                <span className="text-xs text-[var(--muted)]">{`${s.count} sites`}</span>
              </span>
              <DiceIcon size={18} className="shrink-0 text-[var(--accent)]" />
            </button>
          ))}
        </div>
        {rollingSection && <p className="mt-3 text-sm text-[var(--muted)]">Rolling in {sectionTitle(rollingSection)}…</p>}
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
