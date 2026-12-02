"use client";
import { useEffect, useState } from "react";
import { getSuggestions, addSuggestion, type Suggestion } from "../../lib/store";

export default function SuggestPage() {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [category, setCategory] = useState("ai");
  const [sectionList, setSectionList] = useState<{ id: string; title: string }[]>([]);
  useEffect(() => {
    fetch("/api/catalog")
      .then((r) => r.json())
      .then((d) => setSectionList((d.sections ?? []).filter((x: { id: string }) => x.id !== "adult")))
      .catch(() => {});
  }, []);
  const [why, setWhy] = useState("");
  const [done, setDone] = useState(false);
  const [queue, setQueue] = useState<Suggestion[]>(() => (typeof window === "undefined" ? [] : getSuggestions()));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !url.trim()) return;
    addSuggestion({ name: name.trim(), url: url.trim(), category, why: why.trim(), at: new Date().toISOString() });
    setQueue(getSuggestions());
    setDone(true);
    setName(""); setUrl(""); setWhy("");
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8 pt-6">
      <div>
        <h1 className="text-3xl font-black text-[var(--text)]">Suggest a Website</h1>
        <p className="mt-2 text-[var(--muted)]">
          Found a great site that belongs on NexLume? Tell us. Suggestions are saved to a review
          queue on your device and are never auto-published — AJ reviews every suggestion first.
        </p>
      </div>
      {done && (
        <div className="card border-[var(--accent)] p-5" role="status">
          <p className="font-semibold text-[var(--text)]">Thanks — submitted for review.</p>
          <p className="mt-1 text-sm text-[var(--muted)]">Your suggestion is saved in the review queue. It will not appear on NexLume until AJ approves it.</p>
        </div>
      )}
      <form onSubmit={submit} className="card space-y-4 p-6">
        <div>
          <label htmlFor="s-name" className="mb-1 block text-sm font-semibold text-[var(--text)]">Website name</label>
          <input id="s-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Example Site"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--text)] outline-none focus:border-[var(--accent)]" />
        </div>
        <div>
          <label htmlFor="s-url" className="mb-1 block text-sm font-semibold text-[var(--text)]">Website URL</label>
          <input id="s-url" required type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--text)] outline-none focus:border-[var(--accent)]" />
        </div>
        <div>
          <label htmlFor="s-cat" className="mb-1 block text-sm font-semibold text-[var(--text)]">Category</label>
          <select id="s-cat" value={category} onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--text)] outline-none focus:border-[var(--accent)]">
            {sectionList.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="s-why" className="mb-1 block text-sm font-semibold text-[var(--text)]">Why should it be on NexLume?</label>
          <textarea id="s-why" value={why} onChange={(e) => setWhy(e.target.value)} rows={3} placeholder="What makes it useful?"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--text)] outline-none focus:border-[var(--accent)]" />
        </div>
        <button type="submit" className="btn-primary px-5 py-2.5">Submit for review</button>
      </form>
      {queue.length > 0 && (
        <div>
          <h2 className="mb-3 font-bold text-[var(--text)]">Your suggestions on this device ({queue.length})</h2>
          <ul className="space-y-2">
            {queue.map((s, i) => (
              <li key={i} className="card flex items-center justify-between gap-3 p-3 text-sm">
                <span className="min-w-0"><b className="text-[var(--text)]">{s.name}</b> <span className="block truncate text-[var(--muted)]">{s.url}</span></span>
                <span className="shrink-0 rounded-full bg-[var(--surface2)] px-2 py-1 text-xs text-[var(--muted)]">Pending review</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
