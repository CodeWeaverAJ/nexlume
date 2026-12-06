import Link from "next/link";

/** A real 404 view (a deliberate addition — the original returned a blank
 *  view or a bare one-line message for unknown pages). */
export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl space-y-4 pt-16 text-center">
      <p className="font-display text-6xl font-black text-[var(--accent)]">404</p>
      <h1 className="font-display text-2xl font-extrabold text-[var(--text)]">This page isn&apos;t in NexLume.</h1>
      <p className="text-[var(--muted)]">The link may be old, or the page may have moved. The whole catalog is one tap away.</p>
      <Link href="/" className="btn-primary inline-flex px-5 py-2.5">← Home</Link>
    </div>
  );
}
