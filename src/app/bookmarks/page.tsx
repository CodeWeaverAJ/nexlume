"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { SiteGrid, type SiteLite } from "../../components/SiteCard";
import { StarIcon, LockIcon } from "../../components/Icons";
import { getBookmarks, isAdultUnlocked } from "../../lib/store";
import { currentSession, currentDisplayName, signOut } from "../../lib/auth";
import { AdultUnlockModal } from "../../components/AdultGate";
import { BackButton } from "../../components/BackButton";

/** Canonical Bookmarks: back link, 56px lavender star tile, h1, guest
 *  vs signed-in banners with the original's exact copy, count line,
 *  adult-locked red panel, and the original empty states. */
export default function BookmarksPage() {
  const [sites, setSites] = useState<SiteLite[] | null>(null);
  const [total, setTotal] = useState(0);
  const [email, setEmail] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [showUnlock, setShowUnlock] = useState(false);

  // The visit's adult-unlock loads after mount: the server renders
  // locked, so reading it during the first render disagreed for every
  // unlocked visitor (hidden-adult count, lock panel), which React logs
  // as a hydration error. The fetch below re-runs when it flips.
  useEffect(() => { setUnlocked(isAdultUnlocked()); }, []);

  useEffect(() => {
    const slugs = getBookmarks();
    setTotal(slugs.length);
    const s = currentSession();
    setEmail(s?.email ?? null);
    if (s) currentDisplayName().then(setDisplayName);
    if (slugs.length === 0) { setSites([]); return; }
    fetch(`/api/catalog?slugs=${encodeURIComponent(slugs.join(","))}&adultUnlocked=${isAdultUnlocked() ? 1 : 0}`)
      .then((r) => r.json())
      .then((d) => setSites(d.sites ?? []))
      .catch(() => setSites([]));
  }, [unlocked]);

  const hiddenAdult = total - (sites?.length ?? 0);

  return (
    <div className="space-y-6 pt-6">
      <BackButton />
      <div className="flex items-start gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--lavender)]">
          <StarIcon size={28} />
        </span>
        <div>
          <h1 className="font-display text-3xl font-black text-[var(--text)]">Bookmarks</h1>
          <p className="mt-1 max-w-2xl text-[var(--muted)]">
            {email ? "Your personal bookmarks — only yours, saved to your account." : "Every site you've saved, in one place."}
          </p>
          <p className="mt-1 text-sm font-bold text-[var(--faint)]">
            {total} saved · {email ? `Signed in as ${email}` : "guest bookmarks"}
          </p>
        </div>
      </div>

      {email ? (
        <div className="mt-5 flex flex-wrap items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-lg font-black text-white">
            {(displayName ?? email).charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-bold text-[var(--text)]">{displayName ?? email.split("@")[0]} · {email}</p>
            <p className="text-sm text-[var(--muted)]">These bookmarks are saved to your account — sign in with the same email anywhere and they&apos;re here.</p>
          </div>
          <button type="button" className="btn-ghost px-4 py-2 text-sm" onClick={() => { signOut(); setEmail(null); setDisplayName(null); }}>
            Sign out
          </button>
        </div>
      ) : (
        <div className="mt-5 rounded-2xl border border-[var(--accent)] bg-[var(--accent-soft)] p-4">
          <p className="font-bold text-[var(--text)]">You&apos;re saving as a guest</p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Guest bookmarks live on this device only — nobody else sees them, but they don&apos;t follow you. Sign in
            and bookmarks become personal: saved to your email account, only yours, on any device, and the guest
            bookmarks you starred on this device move into your account automatically.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/profile" className="btn-primary px-4 py-2 text-sm">Sign in</Link>
            <Link href="/profile" className="btn-ghost px-4 py-2 text-sm">Create account</Link>
          </div>
        </div>
      )}

      {!unlocked && hiddenAdult > 0 && (
        <div className="rounded-2xl border-2 border-[#dc2626] bg-gradient-to-b from-[#991b1b] to-[#7f1d1d] p-4 text-white">
          <p className="flex items-center gap-2 font-bold"><LockIcon size={16} /> Adults Only — 18+</p>
          <button type="button" onClick={() => setShowUnlock(true)}
            className="mt-3 rounded-xl bg-white px-4 py-2 text-sm font-bold text-[#991b1b]">
            I&apos;m 18+ — show my {hiddenAdult} adult bookmark{hiddenAdult === 1 ? "" : "s"}
          </button>
        </div>
      )}
      {showUnlock && <AdultUnlockModal onUnlocked={() => { setShowUnlock(false); setUnlocked(true); }} onClose={() => setShowUnlock(false)} />}

      {sites === null && <p className="text-sm text-[var(--muted)]">Loading…</p>}
      {sites !== null && sites.length === 0 && total === 0 && (
        <div className="mt-6 flex flex-col items-center rounded-3xl border border-[var(--border)] bg-[var(--surface)] px-5 py-10 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--lavender)]">
            <StarIcon size={32} />
          </span>
          <h2 className="mt-4 text-xl font-black text-[var(--text)]">No bookmarks yet</h2>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-[var(--muted)]">
            Tap the star on any site card and it will wait for you here — your own little corner of the web.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <Link href="/discover" className="btn-primary px-5 py-2.5 text-sm">Discover sites</Link>
            <Link href="/categories" className="btn-ghost px-5 py-2.5 text-sm">Browse categories</Link>
          </div>
        </div>
      )}
      {sites !== null && sites.length === 0 && total > 0 && (
        <div className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-center text-[var(--muted)]">
          Your saved bookmarks are behind the 18+ warning above.
        </div>
      )}
      {sites && sites.length > 0 && (
        <div className="mt-5"><SiteGrid sites={sites} /></div>
      )}
    </div>
  );
}
