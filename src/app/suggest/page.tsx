"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { addSuggestion } from "../../lib/store";
import { SendIcon } from "../../components/Icons";

/** Canonical Suggest a Website: back link, 56px send tile, h1, two
 *  stacked cards ("A website to add" + "Anything else?") with the
 *  original's exact fields, validation messages and success copy. No
 *  sign-in, no footer on this page. Suggestions are saved locally for
 *  hand review — nothing is published automatically. */
export default function SuggestPage() {
  const [sectionList, setSectionList] = useState<{ id: string; title: string }[]>([]);
  useEffect(() => {
    fetch("/api/catalog")
      .then((r) => r.json())
      .then((d) => setSectionList((d.sections ?? []).filter((x: { id: string }) => x.id !== "adult")))
      .catch(() => {});
  }, []);

  // Card 1 — a website to add.
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [category, setCategory] = useState("");
  const [why, setWhy] = useState("");
  const [error1, setError1] = useState("");
  const [sending1, setSending1] = useState(false);
  const [done1, setDone1] = useState(false);

  // Card 2 — anything else.
  const [note, setNote] = useState("");
  const [error2, setError2] = useState("");
  const [sending2, setSending2] = useState(false);
  const [done2, setDone2] = useState(false);

  function submitSite(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) { setError1("Give the website's name."); return; }
    if (!/^https:\/\//i.test(url.trim())) { setError1("That website address doesn't look right — it should start with https://"); return; }
    if (!category) { setError1("Pick which category the site belongs to."); return; }
    if (!why.trim()) { setError1("Add a short note on why it should be added."); return; }
    setError1("");
    setSending1(true);
    setTimeout(() => {
      addSuggestion({ name: name.trim(), url: url.trim(), category, why: why.trim(), at: new Date().toISOString() });
      setSending1(false);
      setDone1(true);
    }, 400);
  }

  function submitGeneral(e: React.FormEvent) {
    e.preventDefault();
    if (!note.trim()) { setError2("Write a few words first."); return; }
    setError2("");
    setSending2(true);
    setTimeout(() => {
      addSuggestion({ name: "", url: "", category: "general", why: note.trim(), at: new Date().toISOString() });
      setSending2(false);
      setDone2(true);
    }, 400);
  }

  const field = "min-h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 text-base text-[var(--text)] outline-none focus:border-[var(--accent)]";

  return (
    <div className="mx-auto max-w-2xl space-y-6 pt-6">
      <Link href="/" className="text-sm text-[var(--muted)] hover:text-[var(--text)]">← Home</Link>
      <div className="flex items-start gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
          <SendIcon size={28} />
        </span>
        <div>
          <h1 className="font-display text-3xl font-black text-[var(--text)]">Suggest a Website</h1>
          <p className="mt-1 max-w-2xl text-[var(--muted)]">Know a site that belongs here? Send it in — every suggestion is saved and checked by hand before anything is added. No account needed.</p>
        </div>
      </div>

      {/* Card 1 — a website to add */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="text-xl font-extrabold text-[var(--text)]">A website to add</h2>
        {done1 ? (
          <div className="mt-4 rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] p-4">
            <p className="font-bold text-[var(--text)]">✓ Got it — thank you! Your suggestion was received and saved for review. If it fits, it will show up in the catalog once it has been checked.</p>
            <button type="button" onClick={() => { setDone1(false); setName(""); setUrl(""); setCategory(""); setWhy(""); }}
              className="btn-ghost mt-3 px-4 py-2 text-sm">Suggest another website</button>
          </div>
        ) : (
          <form onSubmit={submitSite} className="mt-4 space-y-4">
            <div>
              <label htmlFor="s-name" className="mb-1 block text-sm font-semibold text-[var(--text)]">Website name</label>
              <input id="s-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Photopea" className={field} />
            </div>
            <div>
              <label htmlFor="s-url" className="mb-1 block text-sm font-semibold text-[var(--text)]">Website address (URL)</label>
              <input id="s-url" type="url" inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" className={field} />
            </div>
            <div>
              <label htmlFor="s-cat" className="mb-1 block text-sm font-semibold text-[var(--text)]">Which category does it belong to?</label>
              <select id="s-cat" value={category} onChange={(e) => setCategory(e.target.value)} className={field}>
                <option value="">Choose a category…</option>
                {sectionList.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
                <option value="coding">Coding</option>
              </select>
            </div>
            <div>
              <label htmlFor="s-why" className="mb-1 block text-sm font-semibold text-[var(--text)]">Why should it be added?</label>
              <textarea id="s-why" value={why} onChange={(e) => setWhy(e.target.value)} rows={3}
                placeholder="A line or two — what it does, and why it's worth listing."
                className="min-h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-base text-[var(--text)] outline-none focus:border-[var(--accent)]" />
            </div>
            {error1 && <p className="text-sm font-bold text-[var(--cyan)]" role="alert">{error1}</p>}
            <button type="submit" disabled={sending1} className="btn-primary min-h-12 w-full px-5 py-2.5 disabled:opacity-60 sm:w-auto sm:px-8">
              {sending1 ? "Sending…" : "Send suggestion"}
            </button>
          </form>
        )}
      </div>

      {/* Card 2 — anything else */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="text-xl font-extrabold text-[var(--text)]">Anything else?</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">Ideas, problems, a broken link, a category you wish existed — this box takes any suggestion at all.</p>
        {done2 ? (
          <div className="mt-4 rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] p-4">
            <p className="font-bold text-[var(--text)]">✓ Got it — thank you! Your suggestion was received and saved for review.</p>
            <button type="button" onClick={() => { setDone2(false); setNote(""); }}
              className="btn-ghost mt-3 px-4 py-2 text-sm">Send another suggestion</button>
          </div>
        ) : (
          <form onSubmit={submitGeneral} className="mt-4 space-y-4">
            <div>
              <label htmlFor="s-note" className="mb-1 block text-sm font-semibold text-[var(--text)]">Your suggestion</label>
              <textarea id="s-note" value={note} onChange={(e) => setNote(e.target.value)} rows={4} placeholder="Type your suggestion here…"
                className="min-h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-base text-[var(--text)] outline-none focus:border-[var(--accent)]" />
            </div>
            {error2 && <p className="text-sm font-bold text-[var(--cyan)]" role="alert">{error2}</p>}
            <button type="submit" disabled={sending2} className="btn-primary min-h-12 w-full px-5 py-2.5 disabled:opacity-60 sm:w-auto sm:px-8">
              {sending2 ? "Sending…" : "Send suggestion"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
