"use client";
import { useState, type ReactNode } from "react";
import { isAdultUnlocked, setAdultUnlocked } from "../lib/store";
import { LockIcon } from "./Icons";

/** Locked-state panel for the Adults Only section. No adult names/URLs render here. */
export function AdultLockPanel({ onUnlocked }: { onUnlocked?: () => void }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <div className="card mx-auto max-w-lg p-8 text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--surface2)] text-[var(--accent)]">
        <LockIcon size={26} />
      </div>
      <h2 className="text-xl font-bold text-[var(--text)]">Adults Only — 18+</h2>
      <p className="mt-2 text-sm text-[var(--muted)]">
        This section is locked. It only contains adult websites for visitors aged 18 or over.
        Unlocking lasts only for this visit — when you close the tab, it locks again.
      </p>
      {!confirming ? (
        <button type="button" className="btn-primary mt-6 px-5 py-2.5" onClick={() => setConfirming(true)}>
          I am 18 or older — unlock for this visit
        </button>
      ) : (
        <div className="mt-6 flex flex-col items-center gap-3">
          <p className="text-sm text-[var(--text)]">Please confirm: are you 18 years or older?</p>
          <div className="flex gap-3">
            <button type="button" className="btn-primary px-5 py-2.5" onClick={() => { setAdultUnlocked(true); onUnlocked?.(); }}>
              Yes, I am 18+
            </button>
            <button type="button" className="btn-ghost px-5 py-2.5" onClick={() => setConfirming(false)}>Cancel</button>
          </div>
        </div>
      )}
      <p className="mt-4 text-xs text-[var(--muted)]">NexLume does not verify your age — this is an honesty gate.</p>
    </div>
  );
}

/** Wrapper: shows children only when the visit is unlocked, else the lock panel. */
export function AdultGate({ children }: { children: ReactNode }) {
  const [unlocked, setUnlocked] = useState<boolean | null>(() => (typeof window === "undefined" ? null : isAdultUnlocked()));
  if (unlocked === null) return <div className="card mx-auto max-w-lg p-8 text-center text-sm text-[var(--muted)]">Checking lock…</div>;
  if (!unlocked) return <AdultLockPanel onUnlocked={() => setUnlocked(true)} />;
  return <>{children}</>;
}
