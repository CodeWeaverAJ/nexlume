/** Living aurora sky: three blurred gradient ribbons drifting
 *  slowly. Pure CSS animation — no JS, no cost beyond compositing.
 *  The blur is static; only the ribbons move. Pauses while
 *  off-screen (usePauseOffscreen) — the hero sky no longer burns
 *  phone frames after the user scrolls past it. */
"use client";
import { usePauseOffscreen } from "./usePauseOffscreen";

export function Aurora({ faint = false }: { faint?: boolean }) {
  const ref = usePauseOffscreen<HTMLDivElement>();
  return (
    <div ref={ref} className={`aurora ${faint ? "aurora-faint" : ""}`} aria-hidden="true">
      <div className="aurora-ribbon aurora-ribbon-1" />
      <div className="aurora-ribbon aurora-ribbon-2" />
      <div className="aurora-ribbon aurora-ribbon-3" />
    </div>
  );
}
