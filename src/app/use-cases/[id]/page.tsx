import { notFound } from "next/navigation";
import { USE_CASES, getUseCaseSites } from "../../../lib/catalog";
import { UseCaseContent } from "./UseCaseContent";
import { USE_CASE_ICONS } from "../page";
import { CompassIcon } from "../../../components/Icons";

export function generateStaticParams() {
  return USE_CASES.map((u) => ({ id: u.id }));
}

export default async function UseCasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const guide = USE_CASES.find((u) => u.id === id);
  if (!guide) notFound();
  const entries = getUseCaseSites(id, false);
  return (
    <UseCaseContent
      title={guide.title}
      blurb={guide.blurb}
      icon={USE_CASE_ICONS[guide.icon] ?? <CompassIcon size={28} />}
      entries={entries}
      total={entries.length}
    />
  );
}
