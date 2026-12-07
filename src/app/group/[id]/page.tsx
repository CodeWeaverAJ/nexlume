// Parent group page — /group/<id> lists its sub-sections; a sub-section
// card opens /category/<id> (or /discover?section=coding for Coding).
// Groups are presentation + navigation only: leaf section data is
// untouched. Adults Only has no group page — it redirects to the locked
// /category/adult page instead.
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { groupById, sectionGroups } from "../../../lib/catalog";
import { SectionIcon } from "../../../components/SectionIcon";
import { BackButton } from "../../../components/BackButton";
import { ChevronRightIcon, LockIcon } from "../../../components/Icons";

export function generateStaticParams() {
  return sectionGroups(true).map((g) => ({ id: g.id }));
}

export default async function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (id === "adult") redirect("/category/adult");

  const group = groupById(id, true);
  if (!group) notFound();

  const total = group.children.reduce((n, c) => n + c.count, 0);
  return (
    <div className="space-y-6 pt-6">
      <BackButton />
      <div className="flex items-start gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
          <SectionIcon id={group.icon} size={28} />
        </span>
        <div>
          <h1 className="font-display text-3xl font-black text-[var(--text)]">{group.title}</h1>
          <p className="mt-1 max-w-2xl text-[var(--muted)]">{group.blurb}</p>
          <p className="mt-1 text-sm font-bold text-[var(--muted)]">{total} sites · {group.children.length} sections</p>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {group.children.map((c) => {
          const href = c.id === "coding" ? "/discover?section=coding" : `/category/${c.id}`;
          return (
            <Link key={c.id} href={href} className="card card-hover group flex flex-col justify-between gap-3 p-5">
              <span className="flex items-center gap-2 text-[var(--accent)]">
                <SectionIcon id={c.id} size={22} />
                {c.locked && <LockIcon size={16} className="text-[var(--muted)]" />}
              </span>
              <span>
                <span className="font-display block text-lg font-extrabold text-[var(--text)] group-hover:text-[var(--accent)]">{c.title}</span>
                <span className="mt-0.5 block text-sm text-[var(--muted)]">{c.blurb}</span>
              </span>
              <span className="flex items-center justify-between text-xs font-bold text-[var(--muted)]">
                <span>{c.count} sites</span>
                <ChevronRightIcon size={15} className="text-[var(--accent)]" />
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
