"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useLang } from "../../components/LangProvider";
import { SiteLogo, clampWords } from "../../components/SiteLogo";
import { DiceIcon, StarIcon, StarFilled } from "../../components/Icons";
import { DiceFace, useDiceTumble } from "../../components/DiceFace";
import { isAdultUnlocked, getBookmarks, toggleBookmark } from "../../lib/store";

type SectionMeta = { id: string; title: string; count: number };
type SiteLite = { slug: string; name: string; home: string; desc: string; tags: string[]; free: boolean; badge: string; badgeText: string; init: string; sectionId: string };

/** Canonical DiceRoller: big primary "Roll the dice" button; while rolling
 *  a big DiceFace (52px) tumbles with a shuffling site name + "Rolling…";
 *  the reveal is a single surface-2 card with a 56px tile, 24px extrabold
 *  name, section + Free/Paid line, desc line-clamp-2, and Visit / Roll
 *  again / star bookmark actions. The pool respects the Free-only toggle
 *  and the 18+ lock, and never repeats the previous pick (10-try guard). */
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
  const [shuffleName, setShuffleName] = useState("");
  const [rollCount, setRollCount] = useState(0);
  const [freeOnly, setFreeOnly] = useState(false);
  const [saved, setSaved] = useState(false);
  const prevSlug = useRef<string | null>(null);
  const { face, tumble } = useDiceTumble(720);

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

  async function fetchRandom(target?: string, free = freeOnly): Promise<SiteLite | null> {
    try {
      const url = `/api/catalog?random=${target ?? "all"}&adultUnlocked=${isAdultUnlocked() ? 1 : 0}${free ? "&free=1" : ""}`;
      const d = await (await fetch(url)).json();
      return (d.sites?.[0] as SiteLite | undefined) ?? null;
    } catch { return null; }
  }

  async function roll(sectionId?: string) {
    if (rolling) return;
    const target = sectionId ?? activeSection;
    setRolling(true);
    setPick(null);
    // Shuffle names while the dice tumbles: a few random candidates.
    const candidates = (await Promise.all([0, 1, 2, 3].map(() => fetchRandom(target)))).filter((s): s is SiteLite => Boolean(s));
    let winner = candidates[candidates.length - 1] ?? null;
    // Never repeat the previous pick (guard: up to 10 tries).
    for (let tries = 0; tries < 10 && winner && winner.slug === prevSlug.current; tries++) {
      winner = (await fetchRandom(target)) ?? winner;
    }
    const names = candidates.length > 0 ? candidates.map((c) => c.name) : [sectionTitle(target)];
    let ni = 0;
    const shuffleId = setInterval(() => { setShuffleName(names[ni++ % names.length]); }, 120);
    const value = 1 + Math.floor(Math.random() * 6);
    tumble(value, undefined, () => {
      clearInterval(shuffleId);
      setShuffleName("");
      if (winner) {
        prevSlug.current = winner.slug;
        setPick(winner);
        setSaved(getBookmarks().includes(winner.slug));
        setRollCount((c) => c + 1);
      }
      setRolling(false);
    });
  }

  // Deep link (?section=ai) rolls once after mount.
  useEffect(() => {
    const s = params.get("section");
    if (!s) return;
    fetchRandom(s).then((site) => { if (site) { prevSlug.current = site.slug; setPick(site); setSaved(getBookmarks().includes(site.slug)); } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-12 pt-6 lg:space-y-[72px]">
      <div className="text-center">
        <h1 className="font-display text-3xl font-black text-[var(--text)]">{t("discover")}</h1>
        <p className="mx-auto mt-2 max-w-xl text-[var(--muted)]">Roll the dice and let NexLume pick a site for you — from the whole catalog, or from one section.</p>
        {activeSection && (
          <p className="mt-2 text-sm font-semibold text-[var(--accent)]">
            Rolling in {sectionTitle(activeSection)} — <button type="button" onClick={() => router.push("/discover")} className="underline">roll from everything instead</button>
          </p>
        )}
        <label className="mt-3 inline-flex items-center gap-2 text-sm text-[var(--text)]">
          <input type="checkbox" checked={freeOnly} onChange={(e) => setFreeOnly(e.target.checked)} className="h-4 w-4 accent-[#8b5cf6]" />
          Free sites only
        </label>
      </div>

      {/* Big dice */}
      <div className="mx-auto max-w-xl text-center">
        {rolling ? (
          <div className="flex flex-col items-center gap-4">
            <DiceFace value={face} size={52} rolling />
            <p className="font-display text-2xl font-extrabold text-[var(--muted)] sm:text-[24px]">{shuffleName || "Rolling…"}</p>
            <p className="text-sm text-[var(--muted)]">Rolling…</p>
          </div>
        ) : (
          <button type="button" onClick={() => roll()} aria-label={t("surpriseMe")}
            className="btn-primary min-h-14 rounded-2xl px-7 text-lg">
            <DiceIcon size={30} /> Roll the dice
          </button>
        )}

        {pick && !rolling && (
          <div className="dice-reveal mt-6 rounded-2xl border border-[var(--border)] bg-[var(--surface2)] p-5 text-left">
            <div className="flex items-start gap-4">
              <SiteLogo name={pick.name} home={pick.home} size="xl" />
              <div className="min-w-0 flex-1">
                <p className="font-display truncate text-[24px] font-extrabold leading-tight text-[var(--text)] sm:text-[24px]">{pick.name}</p>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  {sectionTitle(pick.sectionId)} · {pick.free ? t("free") : t("paid")}
                </p>
                <p className="mt-1 line-clamp-2 break-words text-sm text-[var(--muted)]">{clampWords(pick.desc, 110)}</p>
              </div>
              <button type="button" aria-label={saved ? `Remove ${pick.name} from bookmarks` : `Bookmark ${pick.name}`}
                onClick={() => setSaved(toggleBookmark(pick.slug).includes(pick.slug))}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--accent)] hover:bg-[var(--surface)]">
                {saved ? <StarFilled size={20} /> : <StarIcon size={20} />}
              </button>
            </div>
            <div className="mt-4 flex gap-2">
              <a href={pick.home} target="_blank" rel="noopener noreferrer" className="btn-primary flex-1 px-4 py-2.5 text-sm">Visit</a>
              <button type="button" onClick={() => roll()} className="btn-ghost flex-1 px-4 py-2.5 text-sm">
                <DiceIcon size={16} /> Roll again
              </button>
            </div>
            {rollCount > 1 && <p className="mt-3 text-center text-xs text-[var(--muted)]" aria-live="polite">roll #{rollCount}</p>}
          </div>
        )}

        {/* Ludo link card, directly under the big dice. */}
        <Link href="/ludo" className="mt-6 flex items-center gap-4 rounded-2xl border border-[var(--accent)]/60 bg-[var(--surface)] p-4 text-left hover:border-[var(--accent)]">
          <span className="dice-idle inline-flex"><DiceFace value={6} size={56} idle /></span>
          <span className="font-display text-xl font-extrabold text-[var(--text)]">Play Ludo Discovery -&gt;</span>
        </Link>
      </div>

      <div>
        <h2 className="font-display mb-4 flex items-center gap-2 text-xl font-extrabold text-[var(--text)]">
          <span className="text-[var(--accent)]"><DiceIcon size={22} /></span>Roll in a section
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {sections.map((s) => (
            <button key={s.id} type="button" onClick={() => { router.push(`/discover?section=${s.id}`); roll(s.id); }} disabled={rolling}
              className={`card card-hover flex items-center justify-between gap-2 p-4 text-left disabled:opacity-50 ${activeSection === s.id ? "border-[var(--accent)]" : ""}`}>
              <span>
                <span className="block font-semibold text-[var(--text)]">{s.title}</span>
                <span className="text-xs text-[var(--muted)]">{`${s.count} sites`}</span>
              </span>
              {rolling ? <DiceFace value={face} size={24} rolling /> : <DiceIcon size={19} className="shrink-0 text-[var(--accent)]" />}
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
