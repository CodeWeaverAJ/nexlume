"use client";
import { useEffect, useRef, useState, type ComponentType } from "react";
import Link from "next/link";
import { BackButton } from "../../components/BackButton";
import { SiteLogo } from "../../components/SiteLogo";
import type { SiteLite } from "../../components/SiteCard";
import { getLudo, saveLudo, isAdultUnlocked, getBookmarks, toggleBookmark, recordClick, type LudoProgress } from "../../lib/store";
import { awardLap, recordVisit } from "../../lib/progress";
import { DiceFace, useDiceTumble } from "../../components/DiceFace";
import {
  LockIcon, TrophyIcon, DiceIcon, CompassIcon, TagIcon, GiftIcon, FlagIcon,
  StarIcon, StarFilled, BotIcon, FilmIcon, MusicIcon, SparkleIcon, BookIcon,
  PanelsIcon, GameIcon, GridIcon, NewsIcon, GradIcon, BagIcon, ClocheIcon,
  SendIcon, BriefcaseIcon, ImageIcon, DownloadIcon,
} from "../../components/Icons";
import { AdultUnlockModal } from "../../components/AdultGate";
import { Reveal } from "../../components/Reveal";
import { Magnetic } from "../../components/Magnetic";

/**
 * Ludo Discovery — as made in the original NexLume, NOT classic Ludo.
 * One player, one violet token, a 52-square ring on a 15×15 board.
 * Any roll moves (no 6-to-enter), no capture, no opponent.
 * Every landing discovers a real site from that square's category;
 * a full lap earns a Discovery badge. The four corner yards and the
 * coloured home arms are decoration, like the original board.
 *
 * Looks match the original exactly: proper yard panels with 2×2 token
 * circles, section GLYPH icons on the category squares (never letters),
 * rounded 3px squares, a spanning FINISH centre, a tappable dice, and a
 * single centred column — no sidebar.
 */

// Classic 52-square Ludo ring (row, col), starting at the red start square.
const PATH: [number, number][] = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5], [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6], [0, 7], [0, 8],
  [1, 8], [2, 8], [3, 8], [4, 8], [5, 8], [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14], [7, 14],
  [8, 14], [8, 13], [8, 12], [8, 11], [8, 10], [8, 9], [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  [14, 7], [14, 6], [13, 6], [12, 6], [11, 6], [10, 6], [9, 6], [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  [7, 0], [6, 0],
];
const STAR = new Set([8, 21, 34, 47]); // bonus roll
const GIFT = new Set([4, 17, 30, 43]); // hidden gem (a site that is not a top pick)
const ADULT = new Set([12, 25, 38]); // locked until the 18+ unlock
// Canonical ring colours: category squares cycle these hues.
const HUES = [262, 210, 190, 330, 150, 20, 285, 175, 240, 350, 95, 200, 310, 130, 45, 225, 275, 160, 15];
// Home-column cells (the four arms leading to the centre) — decorative
// tinted cells, one tint per arm, like the classic board's home runs.
const HOME_ARMS: Record<string, string> = {};
for (const c of [1, 2, 3, 4, 5]) HOME_ARMS[`7,${c}`] = "rgb(139 92 246 / 0.35)";
for (const r of [1, 2, 3, 4, 5]) HOME_ARMS[`${r},7`] = "rgb(34 211 238 / 0.28)";
for (const c of [9, 10, 11, 12, 13]) HOME_ARMS[`7,${c}`] = "rgb(192 132 252 / 0.32)";
for (const r of [9, 10, 11, 12, 13]) HOME_ARMS[`${r},7`] = "rgb(124 58 237 / 0.38)";
// The four corner yards: big tinted panels, each holding a 2×2 grid of
// token circles in a rounded surface panel — exactly like the original.
const YARD_PANELS: { row: string; col: string; tint: string }[] = [
  { row: "1 / span 6", col: "1 / span 6", tint: "rgb(139 92 246 / 0.16)" },
  { row: "1 / span 6", col: "10 / span 6", tint: "rgb(34 211 238 / 0.10)" },
  { row: "10 / span 6", col: "1 / span 6", tint: "rgb(192 132 252 / 0.12)" },
  { row: "10 / span 6", col: "10 / span 6", tint: "rgb(124 58 237 / 0.16)" },
];
// One glyph per section, as in the original — the board squares show the
// section's icon, never a letter.
type IconComp = ComponentType<{ size?: number; className?: string }>;
const SECTION_GLYPH: Record<string, IconComp> = {
  ai: BotIcon, movies: FilmIcon, music: MusicIcon, anime: SparkleIcon,
  books: BookIcon, novels: BookIcon, manga: PanelsIcon, manhwa: BookIcon, manhua: PanelsIcon,
  games: GameIcon, software: GridIcon, news: NewsIcon, learn: GradIcon,
  shopping: BagIcon, sports: TrophyIcon, food: ClocheIcon, travel: SendIcon,
  jobs: BriefcaseIcon, images: ImageIcon, downloads: DownloadIcon, adult: LockIcon,
};

type SectionMeta = { id: string; title: string };

export default function LudoPage() {
  const [progress, setProgress] = useState<LudoProgress>(() => (typeof window === "undefined" ? { laps: 0, discovered: [], badges: [], gamesPlayed: 0 } : getLudo()));
  const [pos, setPos] = useState(0);
  // Refs so the delayed roll always moves from the token's real position,
  // not a stale render closure.
  const posRef = useRef(0);
  const lapsRef = useRef(typeof window === "undefined" ? 0 : getLudo().laps);
  const [message, setMessage] = useState("Roll the dice to start. Every landing discovers a real site.");
  const [found, setFound] = useState<SiteLite | null>(null);
  const [foundSaved, setFoundSaved] = useState(false);
  const [phase, setPhase] = useState<"idle" | "rolling" | "moving">("idle");
  const [freeOnly, setFreeOnly] = useState(false);
  const [sections, setSections] = useState<SectionMeta[]>([]);
  const [showUnlock, setShowUnlock] = useState(false);
  // Starts locked — the same as the server renders — and the visit's
  // adult-unlock loads after mount. Reading it during the first render
  // disagreed for every unlocked visitor (adult squares revealed vs
  // hidden), which React logs as a hydration error.
  const [adultUnlocked, setAdultUnlocked] = useState(false);
  useEffect(() => { setAdultUnlocked(isAdultUnlocked()); }, []);
  // Sites discovered during the current lap, for the lap badge card.
  const [lapSites, setLapSites] = useState<SiteLite[]>([]);
  const [lapBadge, setLapBadge] = useState<{ lap: number; sites: SiteLite[] } | null>(null);
  const [discoveredSites, setDiscoveredSites] = useState<SiteLite[]>([]);
  const { face, tumble } = useDiceTumble(560);

  useEffect(() => {
    fetch(`/api/catalog?adultUnlocked=${isAdultUnlocked() ? 1 : 0}`)
      .then((r) => r.json())
      .then((d) => setSections((d.sections ?? []).filter((s: SectionMeta) => s.id !== "adult")))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (found) setFoundSaved(getBookmarks().includes(found.slug));
  }, [found]);

  function sectionForCell(i: number): SectionMeta | undefined {
    if (sections.length === 0) return undefined;
    return sections[i % sections.length];
  }

  function award(p: LudoProgress, badge: string) {
    if (!p.badges.includes(badge)) p.badges = [...p.badges, badge];
  }

  async function revealSite(kind: "all" | "section" | "gift" | "adult", sectionId?: string) {
    const free = freeOnly ? "&free=1" : "";
    const adult = isAdultUnlocked() ? 1 : 0;
    try {
      if (kind === "gift") {
        // Hidden gem: a site that is not a top pick — retry a few times.
        for (let tries = 0; tries < 4; tries++) {
          const d = await (await fetch(`/api/catalog?random=all&adultUnlocked=${adult}${free}`)).json();
          const site = d.sites?.[0] as SiteLite | undefined;
          if (site && site.badge !== "hot") { setFound(site); recordDiscovery(site, "Hidden Gem"); return; }
          if (site && tries === 3) { setFound(site); recordDiscovery(site, "Hidden Gem"); return; }
        }
        return;
      }
      const random = kind === "section" && sectionId ? sectionId : kind === "adult" ? "adult" : "all";
      const d = await (await fetch(`/api/catalog?random=${random}&adultUnlocked=${adult}${free}`)).json();
      const site = d.sites?.[0] as SiteLite | undefined;
      if (site) { setFound(site); recordDiscovery(site); }
    } catch { /* offline — discovery just skips */ }
  }

  function recordDiscovery(site: SiteLite, badge?: string) {
    // A landing IS a discovery: +10 XP first time, +5 XP once a day
    // after that (progress only — it does not touch the click counts
    // Trending is derived from).
    try { recordVisit(site.slug); } catch { /* progress never breaks a discovery */ }
    setLapSites((prev) => (prev.some((s) => s.slug === site.slug) ? prev : [...prev, site]));
    setDiscoveredSites((prev) => (prev.some((s) => s.slug === site.slug) ? prev : [...prev, site]));
    setProgress((prev) => {
      const next = { ...prev, discovered: Array.from(new Set([...prev.discovered, site.slug])) };
      award(next, "First Discovery");
      if (badge) award(next, badge);
      if (next.discovered.length >= 10) award(next, "Explorer — 10 sites");
      saveLudo(next);
      return next;
    });
  }

  const [adultBlocked, setAdultBlocked] = useState(false);

  function resolveLanding(at: number, value: number) {
    if (ADULT.has(at) && !isAdultUnlocked()) {
      // Canonical: a red 18+ warning panel, and no site is ever shown.
      setAdultBlocked(true);
      setMessage("Adult square — locked. Unlock Adults Only (18+) to discover a site here.");
      setPhase("idle");
      return;
    }
    setAdultBlocked(false);
    if (STAR.has(at)) {
      // The original's exact note. It promises a "bonus roll", but the
      // original grants no automatic re-roll — the star only widens the
      // discovery pool to the whole hub, and the player taps Roll again
      // manually, exactly as on any square.
      setMessage("Star square! This discovery comes from anywhere in the hub — and you get a bonus roll.");
      revealSite("all");
      setPhase("idle");
      return;
    }
    if (GIFT.has(at)) {
      setMessage("Gift square! A hidden gem — a site that is not a top pick.");
      revealSite("gift");
      setPhase("idle");
      return;
    }
    const sec = sectionForCell(at);
    if (at === 0) {
      setMessage(`You rolled ${value} and landed on Start — a random site from the whole hub.`);
      revealSite("all");
    } else if (ADULT.has(at)) {
      setMessage(`You rolled ${value} and landed on an Adults Only square.`);
      revealSite("adult");
    } else if (sec) {
      setMessage(`You rolled ${value} and landed on ${sec.title} — discovering a site from there.`);
      revealSite("section", sec.id);
    } else {
      setMessage(`You rolled ${value} and moved to square ${at + 1}.`);
    }
    setPhase("idle");
  }

  function doRoll() {
    if (phase !== "idle") return;
    setPhase("rolling");
    setFound(null);
    setLapBadge(null);
    const value = 1 + Math.floor(Math.random() * 6);
    setProgress((prev) => { const n = { ...prev }; award(n, "First Roll"); saveLudo(n); return n; });
    // Canonical roll: 560ms face-cycling tumble, then the token steps one
    // square per 190ms — it walks the board, it does not teleport.
    tumble(value, undefined, () => {
      setPhase("moving");
      let step = 0;
      const timer = setInterval(() => {
        step += 1;
        const nextPos = posRef.current + 1;
        const at = nextPos % 52;
        setPos(at);
        posRef.current = at;
        if (step >= value) {
          clearInterval(timer);
          const lapsDone = Math.floor(nextPos / 52);
          if (lapsDone > 0) {
            // A full lap: NO landing reveal — a badge card instead.
            const newLaps = lapsRef.current + lapsDone;
            lapsRef.current = newLaps;
            setLapBadge({ lap: newLaps, sites: lapSites });
            setLapSites([]);
            setProgress((prev) => {
              const n = { ...prev, laps: newLaps, gamesPlayed: prev.gamesPlayed + lapsDone };
              award(n, `Lap ${n.laps} complete — Discovery badge`);
              saveLudo(n);
              return n;
            });
            // A finished lap is also +25 XP in the progress system.
            try { awardLap(newLaps); } catch { /* progress never breaks a lap */ }
            setMessage(`Lap ${newLaps} complete — you went all the way round the board! Discovery badge earned.`);
            setPhase("idle");
            return;
          }
          resolveLanding(at, value);
        }
      }, 190);
    });
  }

  function toggleFoundBookmark() {
    if (!found) return;
    setFoundSaved(toggleBookmark(found.slug).includes(found.slug));
  }

  // The note icon for the reveal card: star / gift / flag / lock, or the
  // landed square's section glyph — same as the original.
  function noteIconFor(at: number) {
    if (STAR.has(at)) return <StarFilled size={16} />;
    if (GIFT.has(at)) return <GiftIcon size={16} />;
    if (at === 0) return <FlagIcon size={16} />;
    if (ADULT.has(at)) return <LockIcon size={16} />;
    const sec = sectionForCell(at);
    const G = (sec && SECTION_GLYPH[sec.id]) ?? SparkleIcon;
    return <G size={16} />;
  }

  const pathIndex = new Map(PATH.map(([r, c], i) => [`${r},${c}`, i]));
  const isYardCell = (r: number, c: number) => (r < 6 && c < 6) || (r < 6 && c > 8) || (r > 8 && c < 6) || (r > 8 && c > 8);
  const isCentreCell = (r: number, c: number) => r >= 6 && r <= 8 && c >= 6 && c <= 8;
  const boardCells: React.ReactNode[] = [];
  for (let r = 0; r < 15; r++) {
    for (let c = 0; c < 15; c++) {
      const key = `${r},${c}`;
      if (isYardCell(r, c) || isCentreCell(r, c)) continue; // yards + centre render as spanning panels
      const idx = pathIndex.get(key);
      if (idx !== undefined) {
        const hue = HUES[idx % HUES.length];
        let bg = "";
        let content: React.ReactNode = null;
        if (idx === 0) {
          bg = "var(--accent)";
          content = <span className="text-white"><FlagIcon size={11} /></span>;
        } else if (ADULT.has(idx)) {
          bg = adultUnlocked ? "rgb(220 38 38 / .45)" : "rgb(127 29 29 / .65)";
          content = <span className="text-white"><LockIcon size={10} /></span>;
        } else if (STAR.has(idx)) {
          bg = "rgb(34 211 238 / .30)";
          content = <span className="text-[var(--cyan)]"><StarFilled size={11} /></span>;
        } else if (GIFT.has(idx)) {
          bg = "rgb(192 132 252 / .32)";
          content = <span className="text-[var(--lavender)]"><GiftIcon size={11} /></span>;
        } else {
          bg = `hsl(${hue} 45% 26%)`;
          const sec = sectionForCell(idx);
          const G = (sec && SECTION_GLYPH[sec.id]) ?? SparkleIcon;
          content = <span style={{ color: `hsl(${hue} 85% 78%)` }}><G size={11} /></span>;
        }
        const isHere = pos === idx;
        boardCells.push(
          <div
            key={key}
            aria-hidden="true"
            className="relative flex aspect-square items-center justify-center rounded-[3px]"
            style={{ gridRow: r + 1, gridColumn: c + 1, background: bg, outline: isHere ? "2px solid #ffffff" : undefined, outlineOffset: -1 }}
          >
            {content}
            {isHere && (
              <span
                className="ludo-token absolute rounded-full"
                title="You"
                style={{
                  inset: "6%",
                  background: "radial-gradient(circle at 32% 30%, #e9d5ff 0%, #a78bfa 38%, #7c3aed 78%)",
                  border: "2px solid #ffffff",
                }}
              />
            )}
          </div>,
        );
      } else if (HOME_ARMS[key] !== undefined) {
        boardCells.push(
          <div
            key={key}
            aria-hidden="true"
            className="aspect-square rounded-[3px]"
            style={{ gridRow: r + 1, gridColumn: c + 1, background: HOME_ARMS[key] }}
          />,
        );
      }
    }
  }

  const foundSectionTitle = found ? (sections.find((s) => s.id === found.sectionId)?.title ?? found.sectionId) : "";
  const busy = phase !== "idle";

  return (
    <div className="rise mx-auto w-full max-w-[560px] pt-6 lg:pt-8">
      <BackButton />
      <header className="mt-3 flex items-start gap-4">
        <span className="flex h-14 w-14 flex-none items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
          <DiceIcon size={28} />
        </span>
        <div className="min-w-0">
          <h1 className="font-display text-3xl font-black leading-tight text-[var(--text)]">Ludo Discovery</h1>
          <p className="mt-1 text-[var(--muted)]">
            One token, one big dice, 52 squares — every square is a category, and every landing discovers a real website.
            Finish a full lap to earn a Discovery badge.
          </p>
        </div>
      </header>
      <p className="mt-2 text-xs text-[var(--muted)]">
        Not classic Ludo: any roll moves (no 6 to enter), no capture, no opponent — just you and the board.
      </p>

      {/* Score strip: badges + discoveries + lap progress, saved when signed in. */}
      <Reveal>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm font-bold">
          <TrophyIcon size={16} /> Discovery badges: <b className="text-[var(--cyan)]">{progress.badges.length}</b>
        </span>
        <span className="flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm font-bold">
          <CompassIcon size={16} /> Sites discovered: <b className="text-[var(--cyan)]">{progress.discovered.length}</b>
        </span>
        <span className="flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm font-bold">
          Lap progress: <b className="text-[var(--cyan)]">{pos + 1} / 52</b>
        </span>
        <button
          type="button"
          aria-pressed={freeOnly}
          onClick={() => setFreeOnly((v) => !v)}
          className={`min-h-10 rounded-full px-3.5 text-sm font-bold ${freeOnly ? "bg-[var(--accent)] text-white" : "border border-[var(--border)] bg-[var(--surface)]"}`}
        >
          <span className="inline-flex items-center gap-1.5"><TagIcon size={14} />Free only</span>
        </button>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--surface-2)]" role="progressbar" aria-valuenow={pos + 1} aria-valuemin={0} aria-valuemax={52}>
        <div className="h-full rounded-full bg-[var(--accent)] transition-all duration-300" style={{ width: `${((pos + 1) / 52) * 100}%` }} />
      </div>
      </Reveal>

      {/* THE BOARD — classic 15×15 Ludo grid, NexLume purple.
        *  Frosted glass panel (futuristic layer): the board is a
        *  hero-level panel, so it gets the glass treatment. */}
      <Reveal>
      <div
        className="card-shadow glass mx-auto mt-5 grid w-full max-w-[560px] gap-[2px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-2"
        style={{ gridTemplateColumns: "repeat(15, minmax(0, 1fr))" }}
        role="img"
        aria-label={`Ludo board. Your token is on square ${pos + 1} of 52.`}
      >
        {YARD_PANELS.map((y, i) => (
          <div
            key={`yard-${i}`}
            aria-hidden="true"
            className="flex items-center justify-center rounded-lg"
            style={{ gridRow: y.row, gridColumn: y.col, background: y.tint }}
          >
            <div className="grid grid-cols-2 gap-[18%] rounded-[20%] bg-[var(--surface)]/70 p-[16%]" style={{ width: "62%", height: "62%" }}>
              {[0, 1, 2, 3].map((d) => (
                <span key={d} className="block rounded-full border-2 border-[var(--accent)]/50 bg-[var(--accent-soft)]" />
              ))}
            </div>
          </div>
        ))}
        <div
          aria-hidden="true"
          className="finish-glow relative flex flex-col items-center justify-center gap-0.5 rounded-md text-white"
          style={{ gridRow: "7 / span 3", gridColumn: "7 / span 3", background: "linear-gradient(135deg, var(--accent) 0%, var(--accent-deep) 100%)" }}
        >
          <TrophyIcon size={20} />
          <span className="font-display text-[9px] font-black tracking-widest sm:text-[11px]">FINISH</span>
        </div>
        {boardCells}
      </div>
      </Reveal>

      {/* Legend */}
      <div className="mx-auto mt-3 flex max-w-[560px] flex-wrap gap-x-4 gap-y-1.5 text-xs font-bold text-[var(--dim)]">
        <span className="inline-flex items-center gap-1.5"><span className="text-[var(--cyan)]"><StarFilled size={13} /></span> Star — bonus roll</span>
        <span className="inline-flex items-center gap-1.5"><span className="text-[var(--lavender)]"><GiftIcon size={13} /></span> Gift — hidden gem</span>
        <span className="inline-flex items-center gap-1.5"><span className="text-[var(--warn)]"><LockIcon size={13} /></span> {adultUnlocked ? "Adults Only — unlocked" : "Adults Only — locked until 18+ unlock"}</span>
        <span className="inline-flex items-center gap-1.5"><span className="text-[var(--accent)]"><FlagIcon size={13} /></span> Start / finish a lap</span>
      </div>

      {/* THE BIG DICE — tap the dice itself, or the button below, to roll. */}
      <Reveal>
      <div className="mx-auto mt-5 flex max-w-[560px] flex-col items-center gap-3">
        <button
          type="button"
          onClick={doRoll}
          disabled={busy}
          aria-label={busy ? "Rolling" : "Tap the dice to roll"}
          className="rounded-[22%] transition-transform disabled:opacity-70"
        >
          <DiceFace value={face} size={92} rolling={phase === "rolling"} idle={phase === "idle"} />
        </button>
        {/* The roll button is magnetic on desktop (drifts a few px
          * toward the cursor) — touch devices never run it. */}
        <Magnetic className="w-full">
        <button
          type="button"
          onClick={doRoll}
          disabled={busy}
          className="btn-primary min-h-14 w-full rounded-2xl px-6 font-display text-lg font-extrabold text-white disabled:opacity-60"
        >
          {phase === "rolling" ? "Rolling…" : phase === "moving" ? "Moving…" : "Tap to roll"}
        </button>
        </Magnetic>
        {freeOnly && <p className="text-sm font-bold text-[var(--muted)]">Free only is on — discoveries come from free sites.</p>}
        <span className="text-sm text-[var(--muted)]">Square {pos + 1} of 52 · Lap {progress.laps + 1}</span>
      </div>
      </Reveal>

      {/* Landing message — shown only when there is no reveal card carrying it. */}
      {!found && !lapBadge && !adultBlocked && (
        <p className="mx-auto mt-4 max-w-md text-center text-sm text-[var(--muted)]" aria-live="polite">{message}</p>
      )}

      {/* Locked adult square: the red 18+ warning, never a site. */}
      {adultBlocked && (
        <div className="adult-warn mx-auto mt-5 max-w-[560px] rounded-2xl p-5 text-center" role="alert">
          <LockIcon size={20} className="mx-auto" />
          <p className="mt-2 font-bold">Adults Only — 18+</p>
          <p className="mt-1 text-sm opacity-90">This square is locked until you unlock Adults Only for this visit. No site is shown here.</p>
          <button type="button" onClick={() => setShowUnlock(true)} className="adult-warn-btn mt-3 min-h-12 rounded-xl px-5 font-bold">I am 18 or older — unlock</button>
          <p className="mt-3 text-sm opacity-90">
            You landed on an Adults Only square. It stays locked — no adult site is ever shown before the unlock. Unlock above, or just roll again.
          </p>
          <button type="button" onClick={doRoll} disabled={busy} className="btn-primary mt-3 min-h-12 w-full rounded-xl font-display font-extrabold text-white disabled:opacity-60">
            Roll again
          </button>
        </div>
      )}

      {/* BADGE — a full lap finished. */}
      {lapBadge && (
        <div className="card-shadow glass mx-auto mt-5 max-w-[560px] rounded-2xl border border-[var(--cyan)]/60 bg-[var(--surface)] p-5 text-center" role="status">
          <span className="badge-pop mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--accent)] text-white">
            <TrophyIcon size={32} />
          </span>
          <h2 className="mt-3 font-display text-2xl font-extrabold text-[var(--text)]">Discovery badge earned!</h2>
          <p className="mt-1 text-[var(--muted)]">
            Lap {lapBadge.lap} complete — you went all the way round the board.
          </p>
          {lapBadge.sites.length > 0 && (
            <>
              <p className="mt-4 text-xs font-extrabold uppercase tracking-wider text-[var(--faint)]">Discovered on this lap</p>
              <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                {lapBadge.sites.map((s) => (
                  <Link key={s.slug} href={`/website/${s.slug}`} className="chip-lift rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-sm font-bold">
                    {s.name}
                  </Link>
                ))}
              </div>
            </>
          )}
          <button type="button" onClick={doRoll} disabled={busy} className="mt-4 min-h-12 rounded-xl border border-[var(--border)] px-5 font-bold disabled:opacity-60">
            Start the next lap — roll again
          </button>
        </div>
      )}

      {/* REVEAL — what the landing square uncovered. */}
      {found && !lapBadge && (
        <div className="card-shadow glass rise mx-auto mt-5 max-w-[560px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4" aria-live="polite">
          <p className="flex items-center gap-2 text-sm font-bold text-[var(--cyan)]">
            {noteIconFor(pos)} {message}
          </p>
          <div className="mt-3 flex items-start gap-3">
            <Link href={`/website/${found.slug}`} className="flex min-w-0 flex-1 items-center gap-3 text-left">
              <SiteLogo name={found.name} home={found.home} size="xl" />
              <span className="min-w-0">
                <span className="block truncate font-display text-2xl font-extrabold text-[var(--text)]">{found.name}</span>
                <span className="mt-1 flex flex-wrap items-center gap-2 text-sm text-[var(--muted)]">
                  {foundSectionTitle}
                  <span className={`pill ${found.free ? "pill-free" : "pill-paid"}`}>{found.free ? "Free" : "Paid"}</span>
                </span>
              </span>
            </Link>
            <button
              type="button"
              onClick={toggleFoundBookmark}
              aria-label={foundSaved ? `Remove ${found.name} from bookmarks` : `Save ${found.name} to bookmarks`}
              aria-pressed={foundSaved}
              className={`flex h-11 w-11 flex-none items-center justify-center rounded-xl border ${foundSaved ? "border-[var(--lavender)] text-[var(--lavender)]" : "border-[var(--border)] text-[var(--faint)]"}`}
            >
              {foundSaved ? <StarFilled size={20} /> : <StarIcon size={20} />}
            </button>
          </div>
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[var(--muted)]">{found.desc}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={found.home} target="_blank" rel="noreferrer" onClick={() => recordClick(found.slug)} className="btn-primary min-h-12 rounded-xl px-5 py-3 font-display font-extrabold text-white">
              Visit →
            </a>
            <button type="button" onClick={toggleFoundBookmark} className="min-h-12 rounded-xl border border-[var(--border)] px-5 py-3 font-bold">
              {foundSaved ? "Bookmarked" : "Bookmark"}
            </button>
            <button type="button" onClick={doRoll} disabled={busy} className="min-h-12 rounded-xl border border-[var(--border)] px-5 py-3 font-bold disabled:opacity-60">
              Roll again
            </button>
          </div>
        </div>
      )}

      {/* This session's discoveries */}
      {discoveredSites.length > 0 && (
        <section aria-label="Discovered in this game" className="mx-auto mt-8 max-w-[560px]">
          <h2 className="font-display text-xl font-extrabold text-[var(--text)]">Discovered in this game</h2>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {discoveredSites.map((s) => (
              <Link
                key={s.slug}
                href={`/website/${s.slug}`}
                className="chip-lift flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] py-1.5 pl-2 pr-3 text-sm font-bold"
              >
                <SiteLogo name={s.name} home={s.home} size="xs" />
                {s.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Your progress */}
      <div className="card mx-auto mt-8 max-w-[560px] p-5">
        <h2 className="font-bold text-[var(--text)]">Your progress</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">Laps completed: <b className="text-[var(--text)]">{progress.laps}</b></p>
        <p className="text-sm text-[var(--muted)]">Sites discovered: <b className="text-[var(--text)]">{progress.discovered.length}</b></p>
        <p className="text-sm text-[var(--muted)]">Games finished: <b className="text-[var(--text)]">{progress.gamesPlayed}</b></p>
        <h3 className="mt-4 text-sm font-semibold text-[var(--text)]">Badges</h3>
        {progress.badges.length === 0
          ? <p className="text-sm text-[var(--muted)]">No badges yet — roll the dice!</p>
          : <div className="mt-2 flex flex-wrap gap-2">{progress.badges.map((b) => <span key={b} className="pill pill-free">{b}</span>)}</div>}
        <p className="mt-3 text-xs text-[var(--muted)]">Progress is saved on this device (per account when signed in, otherwise as a guest).</p>
      </div>
      {showUnlock && <AdultUnlockModal onUnlocked={() => { setShowUnlock(false); setAdultUnlocked(true); }} onClose={() => setShowUnlock(false)} />}
    </div>
  );
}
