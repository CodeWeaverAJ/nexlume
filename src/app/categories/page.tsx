import Link from "next/link";
import { publicSections, codingSites } from "../../lib/catalog";
import { LockIcon, BookIcon, CodeIcon } from "../../components/Icons";

export default function CategoriesPage() {
  const sections = publicSections(false);
  return (
    <div className="space-y-6 pt-6">
      <div>
        <h1 className="text-3xl font-black text-[var(--text)]">Categories</h1>
        <p className="mt-2 max-w-2xl text-[var(--muted)]">Every section in NexLume. Adults Only stays locked until you unlock it for this visit.</p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {sections.map((s) => (
          <Link key={s.id} href={`/category/${s.id}`} className="card group p-4">
            <span className="mb-2 inline-flex text-[var(--accent)]"><BookIcon size={20} /></span>
            <span className="block font-semibold text-[var(--text)] group-hover:text-[var(--accent)]">{s.title}</span>
            <span className="mt-0.5 block text-xs text-[var(--muted)]">{`${s.sites.length} sites`}</span>
            <span className="mt-1 block text-xs text-[var(--muted)]">{s.blurb}</span>
          </Link>
        ))}
        <Link href="/category/coding" className="card group p-4">
          <span className="mb-2 inline-flex text-[var(--accent)]"><CodeIcon size={20} /></span>
          <span className="block font-semibold text-[var(--text)] group-hover:text-[var(--accent)]">Coding</span>
          <span className="mt-0.5 block text-xs text-[var(--muted)]">{`${codingSites.length} sites`}</span>
          <span className="mt-1 block text-xs text-[var(--muted)]">A curated collection for developers — chat and code assistants, learning platforms, and dev tools.</span>
        </Link>
        <Link href="/category/adult" className="card group p-4">
          <span className="mb-2 inline-flex text-red-400"><LockIcon size={20} /></span>
          <span className="block font-semibold text-[var(--text)] group-hover:text-[var(--accent)]">Adults Only</span>
          <span className="mt-0.5 block text-xs text-[var(--muted)]">18+ · Locked</span>
          <span className="mt-1 block text-xs text-[var(--muted)]">Adult websites, hidden until you unlock them for this visit.</span>
        </Link>
      </div>
      <p><Link href="/" className="text-sm font-semibold text-[var(--accent)]">← Back home</Link></p>
    </div>
  );
}
