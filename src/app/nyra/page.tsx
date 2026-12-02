import { NyraChat } from "../../components/NyraChat";

export default function NyraPage() {
  return (
    <div className="pt-6">
      <div className="card overflow-hidden">
        <NyraChat />
      </div>
      <p className="mt-3 text-center text-xs text-[var(--muted)]">
        NYRA only recommends real sites from the NexLume catalog and never invents links.
        Her tone shifts with how you talk to her — be kind and she warms up.
      </p>
    </div>
  );
}
