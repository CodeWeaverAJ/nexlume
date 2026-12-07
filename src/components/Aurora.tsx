/** Living aurora sky: three blurred gradient ribbons drifting
 *  slowly. Pure CSS animation — no JS, no cost beyond compositing.
 *  The blur is static; only the ribbons move. */
export function Aurora({ faint = false }: { faint?: boolean }) {
  return (
    <div className={`aurora ${faint ? "aurora-faint" : ""}`} aria-hidden="true">
      <div className="aurora-ribbon aurora-ribbon-1" />
      <div className="aurora-ribbon aurora-ribbon-2" />
      <div className="aurora-ribbon aurora-ribbon-3" />
    </div>
  );
}
