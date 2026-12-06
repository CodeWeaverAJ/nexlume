"use client";
import { useEffect, useRef, useState } from "react";
import { SiteCard, type SiteLite } from "../../components/SiteCard";
import { SiteLogo } from "../../components/SiteLogo";
import { getLudo, saveLudo, isAdultUnlocked, type LudoProgress } from "../../lib/store";
import { DiceFace, useDiceTumble } from "../../components/DiceFace";
import { LockIcon, TrophyIcon } from "../../components/Icons";
import { AdultUnlockModal } from "../../components/AdultGate";

/**
 * Ludo Discovery — as made in the original NexLume, NOT classic Ludo.
 * One player, one violet token, a 52-square ring on a 15×15 board.
 * Any roll moves (no 6-to-enter), no capture, no opponent.
 * Every landing discovers a real site from that square's category;
 * a full lap earns a Discovery badge. The four corner yards and the
 * coloured home arms are decoration, like the original board.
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
const HOME_ARMS: Record<string, string> = {};
for (const c of [1, 2, 3, 4, 5]) HOME_ARMS[`7,${c}`] = "background:rgb(139 92 246 / .35)";
for (const r of [1, 2, 3, 4, 5]) HOME_ARMS[`${r},7`] = "background:rgb(34 211 238 / .28)";
for (const c of [9, 10, 11, 12, 13]) HOME_ARMS[`7,${c}`] = "background:rgb(192 132 252 / .32)";
for (const r of [9, 10, 11, 12, 13]) HOME_ARMS[`${r},7`] = "background:rgb(124 58 237 / .38)";
const YARD_TINT: Record<string, string> = {};
for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) YARD_TINT[`${r},${c}`] = "background:rgb(139 92 246 / .16)";
for (let r = 0; r < 6; r++) for (let c = 9; c < 15; c++) YARD_TINT[`${r},${c}`] = "background:rgb(34 211 238 / .10)";
for (let r = 9; r < 15; r++) for (let c = 0; c < 6; c++) YARD_TINT[`${r},${c}`] = "background:rgb(192 132 252 / .12)";
for (let r = 9; r < 15; r++) for (let c = 9; c < 15; c++) YARD_TINT[`${r},${c}`] = "background:rgb(124 58 237 / .16)";

type SectionMeta = { id: string; title: string };

const YARD_CIRCLES = new Set([
  "2,2", "2,3", "3,2", "3,3", "2,11", "2,12", "3,11", "3,12",
  "11,2", "11,3", "12,2", "12,3", "11,11", "11,12", "12,11", "12,12",
]);

export default function LudoPage() {
  const [progress, setProgress] = useState<LudoProgress>(() => (typeof window === "undefined" ? { laps: 0, discovered: [], badges: [], gamesPlayed: 0 } : getLudo()));
  const [pos, setPos] = useState(0);
  // Refs so the delayed roll (and the star bonus re-roll) always move from
  // the token's real position, not a stale render closure.
  const posRef = useRef(0);
  const lapsRef = useRef(typeof window === "undefined" ? 0 : getLudo().laps);
  const [message, setMessage] = useState("Roll the dice to start. Every landing discovers a real site.");
  const [found, setFound] = useState<SiteLite | null>(null);
  const [phase, setPhase] = useState<"idle" | "rolling" | "moving">("idle");
  const [freeOnly, setFreeOnly] = useState(false);
  const [sections, setSections] = useState<SectionMeta[]>([]);
  const [showUnlock, setShowUnlock] = useState(false);
  const [adultUnlocked, setAdultUnlocked] = useState(() => (typeof window === "undefined" ? false : isAdultUnlocked()));
  // Sites discovered during the current lap, for the lap badge card.
  const [lapSites, setLapSites] = useState<SiteLite[]>([]);
  const [lapBadge, setLapBadge] = useState<{ lap: number; sites: SiteLite[] } | null>(null);
  const [discoveredSites, setDiscoveredSites] = useState<SiteLite[]>([]);
  const bonusChain = useRef(0);
  const { face, tumble } = useDiceTumble(560);

  useEffect(() => {
    fetch(`/api/catalog?adultUnlocked=${isAdultUnlocked() ? 1 : 0}`)
      .then((r) => r.json())
      .then((d) => setSections((d.sections ?? []).filter((s: SectionMeta) => s.id !== "adult")))
      .catch(() => {});
  }, []);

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
      bonusChain.current = 0;
      return;
    }
    setAdultBlocked(false);
    if (STAR.has(at)) {
      setMessage("Star square! A random site from the whole hub — and you get a bonus roll.");
      revealSite("all");
      // The bonus roll is real, not just text: roll again automatically.
      if (bonusChain.current < 3) {
        bonusChain.current += 1;
        setPhase("idle");
        setTimeout(() => doRoll(), 900);
      } else {
        bonusChain.current = 0;
        setPhase("idle");
      }
      return;
    }
    if (GIFT.has(at)) {
      setMessage("Gift square! A hidden gem — a site that is not a top pick.");
      revealSite("gift");
      setPhase("idle");
      bonusChain.current = 0;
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
    bonusChain.current = 0;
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
            setMessage(`Lap ${newLaps} complete — you went all the way round the board! Discovery badge earned.`);
            setPhase("idle");
            bonusChain.current = 0;
            return;
          }
          resolveLanding(at, value);
        }
      }, 190);
    });
  }

  const pathIndex = new Map(PATH.map(([r, c], i) => [`${r},${c}`, i]));
  const cells = [];
  for (let r = 0; r < 15; r++) {
    for (let c = 0; c < 15; c++) {
      const key = `${r},${c}`;
      const idx = pathIndex.get(key);
      const isCentre = r >= 6 && r <= 8 && c >= 6 && c <= 8;
      const isYard = YARD_TINT[key] !== undefined;
      const isArm = HOME_ARMS[key] !== undefined;
      let style: React.CSSProperties = {};
      let label: React.ReactNode = null;
      if (idx !== undefined) {
        const hue = HUES[idx % HUES.length];
        if (idx === 0) {
          style = { background: "var(--accent)" };
          label = <span className="text-[11px] font-black leading-none text-white">⚑</span>;
        } else if (ADULT.has(idx)) {
          style = { background: adultUnlocked ? "rgb(220 38 38 / .45)" : "rgb(127 29 29 / .65)" };
          label = <LockIcon size={10} className="text-white" />;
        } else if (STAR.has(idx)) {
          style = { background: "rgb(34 211 238 / .30)" };
          label = <span className="text-[11px] font-black leading-none text-cyan-200">★</span>;
        } else if (GIFT.has(idx)) {
          style = { background: "rgb(192 132 252 / .32)" };
          label = <span className="text-[11px] font-black leading-none text-purple-200">✦</span>;
        } else {
          style = { background: `hsl(${hue} 45% 26%)` };
          const sec = sectionForCell(idx);
          label = sec ? <span className="text-[11px] font-bold leading-none" style={{ color: `hsl(${hue} 85% 78%)` }}>{sec.title.charAt(0)}</span> : null;
        }
      } else if (isCentre) {
        style = { background: "linear-gradient(135deg, var(--accent), var(--accent-deep))" };
      } else if (isArm) {
        style = { background: HOME_ARMS[key].replace("background:", "") };
      } else if (isYard) {
        style = { background: YARD_TINT[key].replace("background:", "") };
      } else {
        style = { background: "transparent" };
      }
      cells.push(
        <div key={key} className="relative flex items-center justify-center" style={{ ...style, gridRow: r + 1, gridColumn: c + 1 }}>
          {isCentre && r === 7 && c === 7 && (
            <span className="flex flex-col items-center gap-0.5 text-center text-[9px] font-black leading-tight tracking-wide text-white">
              <TrophyIcon size={12} />FINISH
            </span>
          )}
          {YARD_CIRCLES.has(key) && <span className="h-2.5 w-2.5 rounded-full border border-[var(--accent)]/50 bg-[var(--accent-soft)]" />}
          {idx !== undefined && (
            <>
              {label}
              {pos === idx && (
                <span
                  key={`token-${pos}`}
                  className="ludo-token absolute rounded-full"
                  title="You"
                  style={{
                    inset: "6%",
                    background: "radial-gradient(circle at 35% 30%, #e9d5ff 0%, #a78bfa 45%, #7c3aed 100%)",
                    border: "2px solid #fff",
                    outline: "2px solid #fff",
                    outlineOffset: "-1px",
                  }}
                />
              )}
            </>
          )}
        </div>,
      );
    }
  }

  return (
    <div className="space-y-8 pt-6">
      <div className="text-center">
        <h1 className="font-display text-3xl font-black text-[var(--text)]">Ludo Discovery</h1>
        <p className="mx-auto mt-2 max-w-xl text-[var(--muted)]">
          One token, one big dice, 52 squares — every square is a category, and every landing discovers a real website.
          Finish a full lap to earn a Discovery badge.
        </p>
        <p className="mx-auto mt-1 max-w-xl text-xs text-[var(--muted)]">
          Not classic Ludo: any roll moves (no 6 to enter), no capture, no opponent — just you and the board.
        </p>
      </div>

      {/* Score strip: badges / discovered / lap progress / free-only / bar. */}
      <div className="mx-auto flex max-w-[560px] flex-wrap items-center justify-center gap-2">
        <span className="pill pill-free">Discovery badges <b className="text-cyan-300">{progress.badges.length}</b></span>
        <span className="pill pill-free">Sites discovered <b className="text-cyan-300">{progress.discovered.length}</b></span>
        <span className="pill">Lap progress <b>{pos + 1}/52</b></span>
        <label className="inline-flex items-center gap-1.5 text-sm text-[var(--text)]">
          <input type="checkbox" checked={freeOnly} onChange={(e) => setFreeOnly(e.target.checked)} className="h-4 w-4 accent-[#8b5cf6]" />
          Free only
        </label>
        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface2)]" role="progressbar" aria-valuenow={pos + 1} aria-valuemin={0} aria-valuemax={52}>
          <div className="h-full rounded-full bg-[var(--accent)] transition-all duration-300" style={{ width: `${((pos + 1) / 52) * 100}%` }} />
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="card flex flex-col items-center p-4 sm:p-6">
          <div className="grid w-full max-w-[560px] grid-cols-[repeat(15,minmax(0,1fr))] gap-[2px] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-2" role="img" aria-label="Ludo Discovery board: 52 squares around a 15 by 15 board">
            {cells}
          </div>
          {/* Big dice + Tap to roll, as in the original. */}
          <div className="mt-6 flex w-full max-w-[560px] flex-col items-center gap-4">
            <DiceFace value={face} size={92} rolling={phase === "rolling"} idle={phase === "idle"} />
            <button type="button" onClick={doRoll} disabled={phase !== "idle"} className="btn-primary min-h-14 w-full px-5 py-3 text-lg disabled:opacity-50">
              {phase === "rolling" ? "Rolling…" : phase === "moving" ? "Moving…" : "Tap to roll"}
            </button>
            <span className="text-sm text-[var(--muted)]">Square {pos + 1} of 52 · Lap {progress.laps + 1}</span>
          </div>
          <p className="mt-4 max-w-md text-center text-sm text-[var(--muted)]" aria-live="polite">{message}</p>
          {adultBlocked && (
            <div className="mt-4 w-full max-w-md rounded-2xl border border-[#f87171] bg-[#7f1d1d] p-4 text-center" role="alert">
              <LockIcon size={20} className="mx-auto text-red-300" />
              <p className="mt-2 font-bold text-white">Adults Only — 18+</p>
              <p className="mt-1 text-sm text-red-200">This square is locked until you unlock Adults Only for this visit. No site is shown here.</p>
              <button type="button" onClick={() => setShowUnlock(true)} className="btn-primary mt-3 px-4 py-2 text-sm">I am 18 or older — unlock</button>
            </div>
          )}
          <p className="mt-2 text-center text-xs text-[var(--muted)]">★ Star — bonus roll · ✦ Gift — hidden gem · Adults Only — locked until 18+ unlock · ⚑ Start — finish a lap</p>
        </div>

        <div className="space-y-4">
          <div className="card p-5">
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
          {lapBadge && (
            <div className="badge-pop rounded-2xl border border-cyan-400/60 bg-[var(--surface)] p-5 text-center" role="status">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--accent)] text-white">
                <TrophyIcon size={30} />
              </span>
              <p className="mt-3 font-bold text-[var(--text)]">Discovery badge earned! Lap {lapBadge.lap} complete</p>
              {lapBadge.sites.length > 0 && (
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  {lapBadge.sites.map((s) => <span key={s.slug} className="pill pill-free">{s.name}</span>)}
                </div>
              )}
            </div>
          )}
          {found && (
            <div>
              <h2 className="mb-2 font-bold text-[var(--text)]">Discovered!</h2>
              <SiteCard site={found} />
            </div>
          )}
          {discoveredSites.length > 0 && (
            <div>
              <h2 className="mb-2 font-bold text-[var(--text)]">Discovered in this game</h2>
              <div className="flex flex-wrap gap-2">
                {discoveredSites.map((s) => (
                  <span key={s.slug} className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] py-1 pl-1 pr-3 text-xs text-[var(--text)]">
                    <SiteLogo name={s.name} home={s.home} size="sm" />
                    {s.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      {showUnlock && <AdultUnlockModal onUnlocked={() => { setShowUnlock(false); setAdultUnlocked(true); }} onClose={() => setShowUnlock(false)} />}
    </div>
  );
}
