"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useLang } from "../../components/LangProvider";
import { DiceRoller } from "../../components/DiceRoller";
import { DiceIcon } from "../../components/Icons";
import { SectionIcon } from "../../components/SectionIcon";
import { BackButton } from "../../components/BackButton";
import { DiceFace } from "../../components/DiceFace";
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

  useEffect(() => {
    fetch(`/api/catalog?adultUnlocked=${isAdultUnlocked() ? 1 : 0}`)
      .then((r) => r.json())
      .then((d) => setSections((d.sections ?? []).filter((s: SectionMeta) => s.id !== "adult")))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-12 pt-6 lg:space-y-[72px]">
      <BackButton />
      <div className="text-center">
        <h1 className="font-display text-3xl font-black text-[var(--text)]">{t("discover")}</h1>
        <p className="mx-auto mt-2 max-w-xl text-[var(--muted)]">Roll the dice and let NexLume pick a site for you — from the whole catalog, or from one section.</p>
      </div>

      <DiceRoller initialSection={activeSection} />

      <div>
        <h2 className="font-display mb-4 flex items-center gap-2 text-xl font-extrabold text-[var(--text)]">
          <span className="text-[var(--accent)]"><DiceIcon size={22} /></span>Roll in a section
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {sections.map((s) => (
            <button key={s.id} type="button" onClick={() => router.push(`/discover?section=${s.id}`)}
              className={`card card-hover flex items-center justify-between gap-2 p-4 text-left ${activeSection === s.id ? "border-[var(--accent)]" : ""}`}>
              <span className="flex items-center gap-2.5">
                <span className="text-[var(--accent)]"><SectionIcon id={s.id} size={19} /></span>
                <span>
                  <span className="block font-semibold text-[var(--text)]">{s.title}</span>
                  <span className="text-xs text-[var(--muted)]">{`${s.count} sites`}</span>
                </span>
              </span>
              {activeSection === s.id
                ? <DiceFace value={6} size={24} idle />
                : <DiceIcon size={19} className="shrink-0 text-[var(--accent)]" />}
            </button>
          ))}
        </div>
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
