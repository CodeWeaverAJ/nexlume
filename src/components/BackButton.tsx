"use client";
import { useRouter } from "next/navigation";

/** One consistent back control for every page: ← Back goes back in the
 *  browser history, so it returns to wherever the user came from (the
 *  category list, search, the homepage…) instead of always dumping them
 *  on the homepage. If there is no history to go back to (direct link,
 *  fresh tab), it goes home. */
export function BackButton({ label = "Back", className = "", iconOnly = false }: { label?: string; className?: string; iconOnly?: boolean }) {
  const router = useRouter();
  function goBack() {
    if (typeof window !== "undefined" && window.history.length > 1) router.back();
    else router.push("/");
  }
  if (iconOnly) {
    return (
      <button type="button" onClick={goBack} aria-label="Back"
        className={`shrink-0 rounded-full p-1.5 text-[var(--muted)] transition-colors hover:text-[var(--text)] ${className}`}>
        ←
      </button>
    );
  }
  return (
    <button type="button" onClick={goBack}
      className={`inline-flex items-center gap-1 text-sm font-semibold text-[var(--muted)] transition-colors hover:text-[var(--text)] ${className}`}>
      ← {label}
    </button>
  );
}
