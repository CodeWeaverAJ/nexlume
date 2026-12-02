"use client";
import { useState, type CSSProperties } from "react";
import { SiteCard, type SiteLite } from "../../components/SiteCard";
import { getLudo, saveLudo, isAdultUnlocked, type LudoProgress } from "../../lib/store";
import { DiceIcon } from "../../components/Icons";

const TRACK = 52;
const DISCOVERY_CELLS = new Set([4, 9, 14, 19, 24, 29, 34, 39, 44, 49]);

function cellStyle(i: number): CSSProperties {
  const angle = (i / TRACK) * 360;
  return { transform: `rotate(${angle}deg) translateY(-118px) rotate(${-angle}deg)` };
}

export default function LudoPage() {
  const [progress, setProgress] = useState<LudoProgress>(() => (typeof window === "undefined" ? { laps: 0, discovered: [], badges: [], gamesPlayed: 0 } : getLudo()));
  const [you, setYou] = useState(0);
  const [nyra, setNyra] = useState(26);
  const [dice, setDice] = useState<number | null>(null);
  const [turn, setTurn] = useState<"you" | "nyra">("you");
  const [message, setMessage] = useState("Roll the dice to start. Land on a glowing cell to discover a site.");
  const [found, setFound] = useState<SiteLite | null>(null);
  const [rolling, setRolling] = useState(false);

  function award(p: LudoProgress, badge: string) {
    if (!p.badges.includes(badge)) p.badges = [...p.badges, badge];
  }

  async function revealSite() {
    try {
      const d = await (await fetch(`/api/catalog?random=all&adultUnlocked=${isAdultUnlocked() ? 1 : 0}`)).json();
      const site = d.sites?.[0] as SiteLite | undefined;
      if (site) {
        setFound(site);
        setProgress((prev) => {
          const next = { ...prev, discovered: Array.from(new Set([...prev.discovered, site.slug])) };
          award(next, "First Discovery");
          if (next.discovered.length >= 10) award(next, "Explorer — 10 sites");
          saveLudo(next);
          return next;
        });
      }
    } catch { /* offline — discovery just skips */ }
  }

  function roll() {
    if (rolling || turn !== "you") return;
    setRolling(true);
    setFound(null);
    const value = 1 + Math.floor(Math.random() * 6);
    setDice(value);
    setProgress((prev) => { const n = { ...prev }; award(n, "First Roll"); saveLudo(n); return n; });
    setTimeout(() => {
      const nextPos = you + value;
      const lapsDone = Math.floor(nextPos / TRACK);
      const pos = nextPos % TRACK;
      setYou(pos);
      if (lapsDone > 0) {
        setProgress((prev) => {
          const n = { ...prev, laps: prev.laps + lapsDone, gamesPlayed: prev.gamesPlayed + (prev.laps + lapsDone >= 2 ? 1 : 0) };
          award(n, "Lap 1");
          if (n.laps >= 3) award(n, "Lap 3 — Ludo Master");
          saveLudo(n);
          return n;
        });
        setMessage(`You finished lap ${progress.laps + lapsDone}! ${progress.laps + lapsDone >= 2 ? "Game complete — you win! Play again from the start." : "Keep rolling."}`);
        if (progress.laps + lapsDone >= 2) { setYou(0); setNyra(26); setTurn("you"); setRolling(false); return; }
      } else if (DISCOVERY_CELLS.has(pos)) {
        setMessage(`You landed on a discovery cell! Revealing a site…`);
        revealSite();
      } else {
        setMessage(`You rolled ${value} and moved to cell ${pos + 1}.`);
      }
      // NYRA bot takes a turn after a beat.
      setTimeout(() => {
        const botRoll = 1 + Math.floor(Math.random() * 6);
        setNyra((prev) => (prev + botRoll) % TRACK);
        setMessage((m) => `${m} NYRA rolled ${botRoll}. Your turn — roll again.`);
        setTurn("you");
        setRolling(false);
      }, 900);
    }, 600);
  }

  return (
    <div className="space-y-8 pt-6">
      <div className="text-center">
        <h1 className="text-3xl font-black text-[var(--text)]">Ludo Discovery</h1>
        <p className="mx-auto mt-2 max-w-xl text-[var(--muted)]">
          A simple Ludo race around the board. You are violet, NYRA is cyan. Land on a glowing cell
          to discover a random site from the catalog. Two laps wins the game.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="card flex flex-col items-center p-6">
          <div className="relative h-[280px] w-[280px] sm:h-[320px] sm:w-[320px]">
            <div className="absolute inset-[52px] rounded-full border border-[var(--border)] bg-[var(--surface2)]" />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-center text-sm font-bold text-[var(--muted)]">NEXLUME<br />LUDO</span>
            </div>
            {Array.from({ length: TRACK }, (_, i) => (
              <div key={i} className="absolute left-1/2 top-1/2 -ml-[13px] -mt-[13px]" style={cellStyle(i)}>
                <div className={`flex h-[26px] w-[26px] items-center justify-center rounded-full border text-[10px] font-bold ${
                  DISCOVERY_CELLS.has(i) ? "border-[var(--accent2)] bg-cyan-400/20 text-[var(--accent2)]" : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]"
                }`}>
                  {you === i && <span className="h-3 w-3 rounded-full bg-[var(--accent)] ring-2 ring-white" title="You" />}
                  {nyra === i && <span className="h-3 w-3 rounded-full bg-[var(--accent2)] ring-2 ring-white" title="NYRA" />}
                  {you !== i && nyra !== i && (DISCOVERY_CELLS.has(i) ? "★" : "")}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 flex items-center gap-4">
            <button type="button" onClick={roll} disabled={rolling || turn !== "you"} className="btn-primary px-5 py-3 text-base disabled:opacity-50">
              <DiceIcon size={20} /> {rolling ? "Rolling…" : "Roll dice"}
            </button>
            <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-2xl font-black text-[var(--text)]">
              {dice ?? "–"}
            </span>
          </div>
          <p className="mt-4 max-w-md text-center text-sm text-[var(--muted)]" aria-live="polite">{message}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2 text-xs">
            <span className="pill bg-[var(--surface2)] text-[var(--muted)]"><span className="mr-1 inline-block h-2 w-2 rounded-full bg-[var(--accent)]" /> You · cell {you + 1}</span>
            <span className="pill bg-[var(--surface2)] text-[var(--muted)]"><span className="mr-1 inline-block h-2 w-2 rounded-full bg-[var(--accent2)]" /> NYRA · cell {nyra + 1}</span>
            <span className="pill bg-[var(--surface2)] text-[var(--muted)]">Laps: {progress.laps}</span>
          </div>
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
