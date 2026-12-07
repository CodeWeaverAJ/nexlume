"use client";
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { isAdultUnlocked, setAdultUnlocked } from "../lib/store";
import { LockIcon, XIcon } from "./Icons";

function ageOn(dob: string): number | null {
  if (!dob) return null;
  const birth = new Date(dob + "T00:00:00");
  if (Number.isNaN(birth.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age -= 1;
  return age;
}

/** Real age-confirmation step: date of birth + explicit 18+ confirmation.
 *  The date is checked only in this browser and is never stored or sent
 *  anywhere. Unlock still lasts only for this visit. */
export function AdultUnlockModal({ onUnlocked, onClose }: { onUnlocked: () => void; onClose: () => void }) {
  const [dob, setDob] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  const age = ageOn(dob);
  function unlock() {
    if (age === null) { setError("Enter your date of birth."); return; }
    if (age < 18) { setError("You must be 18 or older to unlock this section."); return; }
    if (!confirmed) { setError("Tick the confirmation box to continue."); return; }
    setAdultUnlocked(true);
    onUnlocked();
  }
  // Rendered through a portal to document.body — NOT inline where it
  // is called. The Freya header (and other call sites) sits under a
  // backdrop-filter, and any ancestor with filter/backdrop-filter
  // becomes the containing block for position:fixed: the modal's
  // inset-0 resolved to the 52px-tall header, its card landed at
  // y=-378 — off the top of the screen — so tapping "18+ locked"
  // on /freya showed a sliver of card and nothing else. Through the
  // portal the fixed overlay is relative to the real viewport.
  // The overlay scrolls (overflow-y-auto + my-auto card) so the form
  // fits even on short screens instead of clipping.
  if (!mounted) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-black/60 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Confirm you are 18 or older">
      <div className="card my-auto w-full max-w-md p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-lg font-bold text-[var(--text)]">Adults Only — 18+</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="rounded-full p-1 text-[var(--muted)] hover:text-[var(--text)]"><XIcon size={18} /></button>
        </div>
        <p className="mt-2 text-sm text-[var(--muted)]">
          This section is only for visitors aged 18 or over. Enter your date of birth and confirm —
          your date is checked on this device only and is never stored or sent anywhere.
          Unlocking lasts only for this visit.
        </p>
        <label htmlFor="adult-dob" className="mt-4 block text-sm font-semibold text-[var(--text)]">Date of birth</label>
        <input
          id="adult-dob"
          type="date"
          value={dob}
          max={new Date().toISOString().slice(0, 10)}
          onChange={(e) => { setDob(e.target.value); setError(""); }}
          className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--text)] outline-none focus:border-[var(--accent)]"
        />
        <label className="mt-4 flex items-start gap-2 text-sm text-[var(--text)]">
          <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[#8b5cf6]" />
          I confirm I am 18 years or older.
        </label>
        {error && <p className="mt-3 text-sm text-red-400" role="alert">{error}</p>}
        <div className="mt-5 flex gap-3">
          <button type="button" className="btn-primary flex-1 px-5 py-2.5" onClick={unlock}>Unlock for this visit</button>
          <button type="button" className="btn-ghost px-5 py-2.5" onClick={onClose}>Cancel</button>
        </div>
        <p className="mt-3 text-xs text-[var(--muted)]">NexLume does not verify your age against any ID — this is an honesty gate.</p>
      </div>
    </div>,
    document.body,
  );
}

/** Locked-state panel for the Adults Only section — canonical red
 *  warning panel (red gradient, 2px red border, white text, white
 *  button with red text). No adult names/URLs render here. The button
 *  opens the DOB age-confirmation modal (the approved 18+ improvement),
 *  never a single-tap unlock. */
export function AdultLockPanel({ onUnlocked }: { onUnlocked?: () => void }) {
  const [showModal, setShowModal] = useState(false);
  return (
    <div className="mx-auto max-w-lg rounded-2xl border-2 border-[#dc2626] bg-gradient-to-b from-[#991b1b] to-[#7f1d1d] p-8 text-center text-white">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white/10 text-white">
        <LockIcon size={26} />
      </div>
      <h2 className="text-xl font-bold">18+ WARNING — Adults Only</h2>
      <p className="mt-2 text-sm text-red-100">
        This section is locked. It only contains adult websites for visitors aged 18 or over.
        Unlocking lasts only for this visit — when you close the tab, it locks again.
      </p>
      <button type="button" className="mt-6 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#991b1b]" onClick={() => setShowModal(true)}>
        I&apos;m 18+ — show this section
      </button>
      {showModal && <AdultUnlockModal onUnlocked={() => { setShowModal(false); onUnlocked?.(); }} onClose={() => setShowModal(false)} />}
      <p className="mt-4 text-xs text-red-200">NexLume does not verify your age — this is an honesty gate.</p>
    </div>
  );
}

/** Wrapper: shows children only when the visit is unlocked, else the lock panel.
 *  Starts in the "checking" state — the same as the server renders — and
 *  reads the visit's unlock in an effect after mount. Reading it during
 *  the first render made the server ("Checking lock…") and the client
 *  (lock panel) disagree, which React logs as hydration error #418 on
 *  every visit to this page. */
export function AdultGate({ children }: { children: ReactNode }) {
  const [unlocked, setUnlocked] = useState<boolean | null>(null);
  useEffect(() => { setUnlocked(isAdultUnlocked()); }, []);
  if (unlocked === null) return <div className="card mx-auto max-w-lg p-8 text-center text-sm text-[var(--muted)]">Checking lock…</div>;
  if (!unlocked) return <AdultLockPanel onUnlocked={() => setUnlocked(true)} />;
  return <>{children}</>;
}
