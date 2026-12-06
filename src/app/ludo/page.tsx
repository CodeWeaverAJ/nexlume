"use client";
import { useEffect, useRef, useState } from "react";
import { SiteCard, type SiteLite } from "../../components/SiteCard";
import { getLudo, saveLudo, isAdultUnlocked, type LudoProgress } from "../../lib/store";
import { DiceIcon } from "../../components/Icons";

/**
 * Ludo Discovery — as made in the Muse version, NOT classic Ludo.
 * One player, one purple token, a 52-square ring on a 15×15 board.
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
const HOME_ARMS: Record<string, string> = {};
for (const c of [1, 2, 3, 4, 5]) HOME_ARMS[`7,${c}`] = "bg-red-500/15";
for (const r of [1, 2, 3, 4, 5]) HOME_ARMS[`${r},7`] = "bg-emerald-500/15";
for (const c of [9, 10, 11, 12, 13]) HOME_ARMS[`7,${c}`] = "bg-amber-500/15";
for (const r of [9, 10, 11, 12, 13]) HOME_ARMS[`${r},7`] = "bg-cyan-500/15";
const YARD_TINT: Record<string, string> = {};
for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) YARD_TINT[`${r},${c}`] = "bg-red-500/10";
for (let r = 0; r < 6; r++) for (let c = 9; c < 15; c++) YARD_TINT[`${r},${c}`] = "bg-emerald-500/10";
for (let r = 9; r < 15; r++) for (let c = 0; c < 6; c++) YARD_TINT[`${r},${c}`] = "bg-amber-500/10";
for (let r = 9; r < 15; r++) for (let c = 9; c < 15; c++) YARD_TINT[`${r},${c}`] = "bg-cyan-500/10";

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
  const [dice, setDice] = useState<number | null>(null);
  const [message, setMessage] = useState("Roll the dice to start. Every landing discovers a real site.");
  const [found, setFound] = useState<SiteLite | null>(null);
  const [rolling, setRolling] = useState(false);
  const [freeOnly, setFreeOnly] = useState(false);
  const [sections, setSections] = useState<SectionMeta[]>([]);
  const bonusChain = useRef(0);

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
    setProgress((prev) => {
      const next = { ...prev, discovered: Array.from(new Set([...prev.discovered, site.slug])) };
      award(next, "First Discovery");
      if (badge) award(next, badge);
      if (next.discovered.length >= 10) award(next, "Explorer — 10 sites");
      saveLudo(next);
      return next;
    });
  }

  function doRoll() {
    if (rolling) return;
    setRolling(true);
    setFound(null);
    const value = 1 + Math.floor(Math.random() * 6);
    setDice(value);
    setProgress((prev) => { const n = { ...prev }; award(n, "First Roll"); saveLudo(n); return n; });
    setTimeout(() => {
      const nextPos = posRef.current + value;
      const lapsDone = Math.floor(nextPos / 52);
      const at = nextPos % 52;
      setPos(at);
      posRef.current = at;
      if (lapsDone > 0) {
        // A full lap earns a Discovery badge — the landing site is skipped
        // on a lap-completing roll, as in the original.
        const newLaps = lapsRef.current + lapsDone;
        lapsRef.current = newLaps;
        setProgress((prev) => {
          const n = { ...prev, laps: newLaps, gamesPlayed: prev.gamesPlayed + lapsDone };
          award(n, `Lap ${n.laps} complete — Discovery badge`);
          saveLudo(n);
          return n;
        });
        setMessage(`Lap ${newLaps} complete — you went all the way round the board! Discovery badge earned. Roll again for the next lap.`);
        setRolling(false);
        bonusChain.current = 0;
        return;
      }
      if (ADULT.has(at) && !isAdultUnlocked()) {
        setMessage("Adult square — locked. Unlock Adults Only (18+) to discover a site here.");
        setRolling(false);
        bonusChain.current = 0;
        return;
      }
      if (STAR.has(at)) {
        setMessage("Star square! Bonus roll — rolling again for you…");
        revealSite("section", sectionForCell(at)?.id);
        // The bonus roll is real, not just text: roll again automatically.
        if (bonusChain.current < 3) {
          bonusChain.current += 1;
          setTimeout(() => { setRolling(false); doRoll(); }, 900);
        } else {
          bonusChain.current = 0;
          setRolling(false);
        }
        return;
      }
      if (GIFT.has(at)) {
        setMessage("Gift square! A hidden gem — a site that is not a top pick.");
        revealSite("gift");
        setRolling(false);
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
      setRolling(false);
      bonusChain.current = 0;
    }, 600);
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
      let cls = "border border-[var(--border)]/40";
      let label = "";
      if (idx !== undefined) {
        cls += ADULT.has(idx) ? " bg-red-500/20" : STAR.has(idx) ? " bg-cyan-400/20" : GIFT.has(idx) ? " bg-amber-400/20" : " bg-[var(--surface)]";
        if (STAR.has(idx)) label = "★";
        else if (GIFT.has(idx)) label = "✦";
        else if (ADULT.has(idx)) label = "18+";
        else if (idx === 0) label = "▶";
      } else if (isCentre) {
        cls += " bg-[var(--surface2)]";
      } else if (isArm) {
        cls += ` ${HOME_ARMS[key]}`;
      } else if (isYard) {
        cls += ` ${YARD_TINT[key]}`;
      } else {
        cls += " bg-transparent border-transparent";
      }
      cells.push(
        <div key={key} className={`relative flex items-center justify-center ${cls}`} style={{ gridRow: r + 1, gridColumn: c + 1 }}>
          {isCentre && r === 7 && c === 7 && <span className="text-center text-[9px] font-black leading-tight tracking-wide text-[var(--text)]">FINISH</span>}
          {YARD_CIRCLES.has(key) && <span className="h-2.5 w-2.5 rounded-full border border-[var(--border)] bg-[var(--surface)]" />}
          {idx !== undefined && (
            <>
              <span className="text-[9px] font-bold leading-none text-[var(--muted)]">{label}</span>
              {pos === idx && <span className="absolute h-4 w-4 rounded-full bg-[var(--accent)] ring-2 ring-white" title="You" />}
            </>
          )}
        </div>,
      );
    }
  }

  return (
    <div className="space-y-8 pt-6">
      <div className="text-center">
        <h1 className="text-3xl font-black text-[var(--text)]">Ludo Discovery</h1>
        <p className="mx-auto mt-2 max-w-xl text-[var(--muted)]">
          One token, one big dice, 52 squares — every square is a category, and every landing discovers a real website.
          Finish a full lap to earn a Discovery badge.
        </p>
        <p className="mx-auto mt-1 max-w-xl text-xs text-[var(--muted)]">
          Not classic Ludo: any roll moves (no 6 to enter), no capture, no opponent — just you and the board.
        </p>
        <label className="mt-3 inline-flex items-center gap-2 text-sm text-[var(--text)]">
          <input type="checkbox" checked={freeOnly} onChange={(e) => setFreeOnly(e.target.checked)} className="h-4 w-4 accent-[#8b5cf6]" />
          Free sites only
        </label>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="card flex flex-col items-center p-4 sm:p-6">
          <div className="grid w-full max-w-[420px] grid-cols-[repeat(15,minmax(0,1fr))] overflow-hidden rounded-xl border border-[var(--border)]" role="img" aria-label="Ludo Discovery board: 52 squares around a 15 by 15 board">
            {cells}
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            <button type="button" onClick={doRoll} disabled={rolling} className="btn-primary px-5 py-3 text-base disabled:opacity-50">
              <DiceIcon size={20} /> {rolling ? "Rolling…" : "Roll dice"}
            </button>
            <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-2xl font-black text-[var(--text)]">
              {dice ?? "–"}
            </span>
            <span className="text-sm text-[var(--muted)]">Square {pos + 1} of 52 · Lap {progress.laps + 1}</span>
          </div>
          <p className="mt-4 max-w-md text-center text-sm text-[var(--muted)]" aria-live="polite">{message}</p>
          <p className="mt-2 text-center text-xs text-[var(--muted)]">★ Star = bonus roll · ✦ Gift = hidden gem · 18+ = Adults Only square (locked until you unlock it)</p>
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
          {found && (
            <div>
              <h2 className="mb-2 font-bold text-[var(--text)]">Discovered!</h2>
              <SiteCard site={found} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
