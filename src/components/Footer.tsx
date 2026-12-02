"use client";
import { useState } from "react";
import Link from "next/link";
import { useLang, LANGS } from "./LangProvider";
import { ChatIcon, XIcon, LockIcon } from "./Icons";

export function Footer() {
  const { t, lang, setLangCode } = useLang();
  const [contactOpen, setContactOpen] = useState(false);
  return (
    <footer className="mt-16 border-t border-[var(--border)] bg-[var(--surface)]">
      <div className="mx-auto max-w-7xl px-4 py-10">
        <div className="grid gap-8 md:grid-cols-3">
          {/* Talk to NYRA card — CSS orb graphic, not a stock photo */}
          <div className="card flex items-center gap-4 p-5">
            <div className="nyra-orb" aria-hidden="true" />
            <div className="min-w-0">
              <p className="font-bold text-[var(--text)]">Talk to NYRA</p>
              <p className="text-sm text-[var(--muted)]">Your intelligent companion. Ask for a site, a song, or the news.</p>
              <Link href="/nyra" className="btn-primary mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 text-sm">
                <ChatIcon size={15} /> {t("chatWithNyra")}
              </Link>
            </div>
          </div>
          <div>
            <p className="font-bold text-[var(--text)]">NEXLUME</p>
            <p className="mt-2 text-sm text-[var(--muted)]">
              A personal discovery site by AJ — 147 hand-picked websites in one place.
              Made by AJ. © 2026 NEXLUME.
            </p>
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-red-500/50 px-2.5 py-1 text-xs font-semibold text-red-400">
              <LockIcon size={13} /> 18+ Adults Only section is age-gated
            </p>
            <div className="mt-4 flex items-center gap-2">
              <label htmlFor="footer-lang" className="text-sm text-[var(--muted)]">{t("language")}</label>
              <select id="footer-lang" value={lang} onChange={(e) => setLangCode(e.target.value as never)}
                className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-2 py-1.5 text-sm text-[var(--text)]">
                {LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
              </select>
            </div>
          </div>
          <div className="flex flex-col gap-2 text-sm">
            <Link className="text-[var(--muted)] hover:text-[var(--text)]" href="/about">{t("about")}</Link>
            <Link className="text-[var(--muted)] hover:text-[var(--text)]" href="/privacy">{t("privacy")}</Link>
            <Link className="text-[var(--muted)] hover:text-[var(--text)]" href="/terms">{t("terms")}</Link>
            <Link className="text-[var(--muted)] hover:text-[var(--text)]" href="/suggest">{t("suggestSite")}</Link>
            <Link className="text-[var(--muted)] hover:text-[var(--text)]" href="/use-cases">{t("useCases")}</Link>
            <Link className="text-[var(--muted)] hover:text-[var(--text)]" href="/daily">{t("daily")}</Link>
            <button type="button" onClick={() => setContactOpen(true)} className="w-fit text-left text-[var(--muted)] hover:text-[var(--text)]">Contact</button>
          </div>
        </div>
        <p className="mt-8 border-t border-[var(--border)] pt-4 text-center text-xs text-[var(--muted)]">
          EXPLORE BEYOND LIMITS · Made by AJ · © 2026 NEXLUME
        </p>
      </div>
      {contactOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Contact">
          <div className="card w-full max-w-md p-6">
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-lg font-bold text-[var(--text)]">Contact</h2>
              <button type="button" aria-label="Close" onClick={() => setContactOpen(false)} className="rounded-full p-1 text-[var(--muted)] hover:text-[var(--text)]"><XIcon size={18} /></button>
            </div>
            <p className="mt-3 text-sm text-[var(--muted)]">
              NexLume has no support inbox yet — messages sent here are not read by anyone.
              The best way to reach AJ about NexLume is the Suggest a Website page, where your
              suggestion is saved on your own device for review. A real contact email will be
              added here when one exists.
            </p>
            <button type="button" className="btn-primary mt-5 px-4 py-2" onClick={() => setContactOpen(false)}>Got it</button>
          </div>
        </div>
      )}
    </footer>
  );
}
