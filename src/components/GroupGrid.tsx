// Group cards — shared by the homepage "Explore Categories" grid and
// /categories. Parent groups (Learn & Build, Reading, Comics, Watch &
// Listen, Play, Everyday, Adults Only) open /group/<id>; the Adults
// Only card links straight to /category/adult (locked page) instead.
import Link from "next/link";
import { LockIcon, ChevronRightIcon } from "./Icons";
import { SectionIcon } from "./SectionIcon";
import type { SectionGroup } from "../lib/catalog";

export function GroupGrid({ groups, adultUnlocked }: { groups: SectionGroup[]; adultUnlocked: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
      {groups.map((g) => {
        const isAdult = g.id === "adult";
        const total = g.children.reduce((n, c) => n + c.count, 0);
        const href = isAdult ? "/category/adult" : `/group/${g.id}`;
        const locked = isAdult && !adultUnlocked;
        return (
          <Link key={g.id} href={href} className="card card-hover group flex flex-col justify-between gap-3 p-5">
            <span className="flex items-center gap-2">
              <span className="text-[var(--accent)]"><SectionIcon id={g.icon} size={22} /></span>
              {locked && <LockIcon size={16} className="text-[var(--muted)]" />}
            </span>
            <span>
              <span className="font-display block text-lg font-extrabold text-[var(--text)] group-hover:text-[var(--accent)]">{g.title}</span>
              <span className="mt-0.5 block text-sm text-[var(--muted)]">{g.blurb}</span>
            </span>
            <span className="flex items-center justify-between text-xs font-bold text-[var(--muted)]">
              <span>{total} sites · {g.children.map((c) => c.title).join(" · ")}</span>
              <ChevronRightIcon size={15} className="text-[var(--accent)]" />
            </span>
          </Link>
        );
      })}
    </div>
  );
}
