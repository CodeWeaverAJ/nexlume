"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { SiteLogo } from "./SiteLogo";
import { DiceFace, useDiceTumble } from "./DiceFace";
import { DiceIcon, StarIcon, StarFilled } from "./Icons";
import { getBookmarks, toggleBookmark } from "../lib/store";
import type { SiteLite } from "./SiteCard";

/** Canonical small section dice (the "Roll" pill in a SectionDiceHeader):
 *  while rolling it shows a white DiceFace (24px) + "Rolling…"; the
 *  reveal is a compact card (rounded-xl, border, surface, p-4) with one
 *  random site from the given pool (Visit / Roll again / bookmark star). */
export function SectionDice({ sites, label }: { sites: SiteLite[]; label: string }) {
  const [rolling, setRolling] = useState(false);
  const [pick, setPick] = useState<SiteLite | null>(null);
  const [saved, setSaved] = useState(false);
  const prevSlug = useRef<string | null>(null);
  const { face, tumble } = useDiceTumble(720);

  function roll() {
    if (rolling || sites.length === 0) return;
    setRolling(true);
    setPick(null);
    let winner = sites[Math.floor(Math.random() * sites.length)];
    for (let tries = 0; tries < 10 && winner.slug === prevSlug.current; tries++) {
      winner = sites[Math.floor(Math.random() * sites.length)];
    }
    const value = 1 + Math.floor(Math.random() * 6);
    tumble(value, undefined, () => {
      prevSlug.current = winner.slug;
      setPick(winner);
      setSaved(getBookmarks().includes(winner.slug));
      setRolling(false);
    });
  }

  return (
    <div>
      <button type="button" onClick={roll} disabled={rolling} aria-label={label}
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-sm font-bold text-[var(--text)] hover:border-[var(--accent)] disabled:opacity-50">
        {rolling ? <><DiceFace value={face} size={24} rolling /> Rolling…</> : <><DiceIcon size={19} className="text-[var(--accent)]" /> Roll</>}
      </button>
      {pick && !rolling && (
        <div className="dice-reveal mt-3 flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <SiteLogo name={pick.name} home={pick.home} />
          <span className="min-w-0 flex-1">
            <Link href={`/website/${pick.slug}`} className="block truncate font-bold text-[var(--text)] hover:text-[var(--accent)]">{pick.name}</Link>
            <span className="mt-0.5 flex flex-wrap items-center gap-2">
              <span className={`pill ${pick.free ? "pill-free" : "pill-paid"}`}>{pick.free ? "Free" : "Paid"}</span>
            </span>
          </span>
          <a href={pick.home} target="_blank" rel="noopener noreferrer" className="btn-primary shrink-0 px-3 py-1.5 text-sm">Visit</a>
          <button type="button" onClick={roll} className="btn-ghost shrink-0 px-3 py-1.5 text-sm">Roll again</button>
          <button type="button" aria-label={saved ? `Remove ${pick.name} from bookmarks` : `Bookmark ${pick.name}`}
            onClick={() => setSaved(toggleBookmark(pick.slug).includes(pick.slug))}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--accent)] hover:bg-[var(--surface2)]">
            {saved ? <StarFilled size={18} /> : <StarIcon size={18} />}
          </button>
        </div>
      )}
    </div>
  );
}
