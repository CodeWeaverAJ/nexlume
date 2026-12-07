import { sectionGroups } from "../../lib/catalog";
import { GroupGrid } from "../../components/GroupGrid";
import { BackButton } from "../../components/BackButton";

export default function CategoriesPage() {
  const groups = sectionGroups(false);
  return (
    <div className="space-y-6 pt-6">
      <BackButton />
      <div>
        <h1 className="font-display text-3xl font-black text-[var(--text)]">Categories</h1>
        <p className="mt-2 max-w-2xl text-[var(--muted)]">Every group in NexLume — open a group to see its sections, then their sites. Adults Only stays locked until you unlock it for this visit.</p>
      </div>
      <GroupGrid groups={groups} adultUnlocked={false} />
    </div>
  );
}
