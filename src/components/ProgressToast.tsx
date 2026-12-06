"use client";
import { useEffect, useState } from "react";
import { TrophyIcon } from "./Icons";
import type { ProgressEventDetail } from "../lib/progress";

/** Global celebration toast: level-ups and completed collections only —
 *  a small note near the bottom, gone after a few seconds. Never fires
 *  for an ordinary visit (that would get noisy fast). */
export function ProgressToast() {
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onProgress = (e: Event) => {
      const d = (e as CustomEvent<ProgressEventDetail>).detail;
      const parts: string[] = [];
      if (d.levelUp) parts.push(`Level ${d.levelUp.level} — ${d.levelUp.name}`);
      for (const c of d.completed ?? []) parts.push(`${c.title} collection complete`);
      if (parts.length === 0) return;
      setNote(parts.join(" · "));
      clearTimeout(timer);
      timer = setTimeout(() => setNote(null), 4200);
    };
    window.addEventListener("nexlume:progress", onProgress);
    return () => { window.removeEventListener("nexlume:progress", onProgress); clearTimeout(timer); };
  }, []);

  if (!note) return null;
  return (
    <div
      role="status"
      className="rise fixed bottom-[calc(168px+env(safe-area-inset-bottom))] left-1/2 z-[70] flex max-w-[92vw] -translate-x-1/2 items-center gap-2 rounded-full border border-[var(--lavender)]/50 bg-[var(--surface2)] px-4 py-2.5 text-sm font-bold text-[var(--text)] shadow-[0_12px_30px_-8px_rgb(0_0_0/0.7)] lg:bottom-6"
    >
      <span className="text-[var(--lavender)]"><TrophyIcon size={16} /></span>
      <span className="truncate">{note}</span>
    </div>
  );
}
