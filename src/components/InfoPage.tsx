import Link from "next/link";

/** Canonical info page: back link + one article card (max-w-2xl,
 *  rounded-2xl, surface, border, p-6), h1 24px extrabold, paragraphs
 *  leading-relaxed dim. */
export function InfoPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl pt-6">
      <Link href="/" className="text-sm text-[var(--muted)] hover:text-[var(--text)]">← Home</Link>
      <article className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[0_1px_2px_rgb(4_2_12/0.5),0_10px_28px_-14px_rgb(4_2_12/0.75)]">
        <h1 className="font-display text-2xl font-extrabold text-[var(--text)]">{title}</h1>
        <div className="mt-3 space-y-3 leading-relaxed text-[var(--muted)]">{children}</div>
      </article>
    </div>
  );
}
