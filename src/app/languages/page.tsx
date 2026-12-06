"use client";
import Link from "next/link";
import { useLang, LANGS } from "../../components/LangProvider";

/** Languages page — the 12 interface languages, opened from the footer
 *  language bar. Site descriptions stay in English. */
export default function LanguagesPage() {
  const { lang, setLangCode } = useLang();
  return (
    <div className="mx-auto max-w-2xl space-y-6 pt-6">
      <Link href="/" className="text-sm text-[var(--muted)] hover:text-[var(--text)]">← Home</Link>
      <div>
        <h1 className="font-display text-3xl font-black text-[var(--text)]">Language</h1>
        <p className="mt-2 text-[var(--muted)]">Choose the language for NexLume&apos;s interface. Site descriptions stay in English.</p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {LANGS.map((l) => (
          <button key={l.code} type="button" onClick={() => setLangCode(l.code)}
            className={`card card-hover flex items-center justify-between p-4 text-left ${lang === l.code ? "border-[var(--accent)]" : ""}`}>
            <span>
              <span className="block font-bold text-[var(--text)]">{l.label}</span>
              <span className="block text-xs uppercase tracking-wider text-[var(--muted)]">{l.code}</span>
            </span>
            {lang === l.code && <span className="text-[var(--accent)]">✓</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
