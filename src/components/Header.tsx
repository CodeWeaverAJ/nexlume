"use client";
import { type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang, LANGS } from "./LangProvider";
import { currentSession } from "../lib/auth";
import { CompassIcon, GridIcon, SparkleIcon, TrendIcon, BookmarkIcon, UserIcon, ChatIcon, SunIcon, MoonIcon, HomeIcon, DiceIcon } from "./Icons";

export function Header() {
  const { t, lang, setLangCode, theme, toggleTheme } = useLang();
  const pathname = usePathname();
  // Read at render: Header re-renders on every navigation (usePathname), so
  // the signed-in ring refreshes right after login/logout without an effect.
  const signedIn = typeof window !== "undefined" && Boolean(currentSession());
  const link = (href: string, label: string, icon: ReactNode) => (
    <Link key={href} href={href} className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm ${pathname === href ? "bg-[var(--surface2)] text-[var(--text)]" : "text-[var(--muted)] hover:text-[var(--text)]"}`}>
      {icon}<span className="hidden lg:inline">{label}</span>
    </Link>
  );
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3">
        <Link href="/" className="mr-2 flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent)] font-black text-white">N</span>
          <span className="text-lg font-black tracking-wide text-[var(--text)]">NEXLUME</span>
        </Link>
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {link("/discover", t("discover"), <CompassIcon size={16} />)}
          {link("/#categories", t("categories"), <GridIcon size={16} />)}
          {link("/category/ai", t("aiTools"), <SparkleIcon size={16} />)}
          {link("/#trending", t("trending"), <TrendIcon size={16} />)}
          {link("/bookmarks", t("bookmarks"), <BookmarkIcon size={16} />)}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <select aria-label={t("language")} value={lang} onChange={(e) => setLangCode(e.target.value as never)}
            className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 text-sm text-[var(--text)]">
            {LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
          </select>
          <button type="button" onClick={toggleTheme} aria-label={theme === "dark" ? t("lightMode") : t("darkMode")}
            className="rounded-full border border-[var(--border)] p-2 text-[var(--muted)] hover:text-[var(--text)]">
            {theme === "dark" ? <SunIcon size={16} /> : <MoonIcon size={16} />}
          </button>
          <Link href="/nyra" className="btn-primary hidden items-center gap-1.5 px-3 py-1.5 text-sm sm:inline-flex">
            <ChatIcon size={16} /> {t("nyra")}
          </Link>
          <Link href="/profile" aria-label={t("profile")}
            className={`rounded-full border p-2 ${signedIn ? "border-[var(--accent)] text-[var(--accent)]" : "border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]"}`}>
            <UserIcon size={16} />
          </Link>
        </div>
      </div>
    </header>
  );
}

export function MobileNav() {
  const { t } = useLang();
  const pathname = usePathname();
  const items = [
    { href: "/", label: t("home"), icon: <HomeIcon size={20} /> },
    { href: "/discover", label: t("discover"), icon: <CompassIcon size={20} /> },
    { href: "/#categories", label: t("categories"), icon: <GridIcon size={20} /> },
    { href: "/ludo", label: t("ludo"), icon: <DiceIcon size={20} /> },
    { href: "/profile", label: t("profile"), icon: <UserIcon size={20} /> },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-[var(--bg)]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" aria-label="Mobile">
      <div className="grid grid-cols-5">
        {items.map((it) => (
          <Link key={it.href} href={it.href} className={`flex flex-col items-center gap-0.5 py-2 text-[11px] ${pathname === it.href ? "text-[var(--accent)]" : "text-[var(--muted)]"}`}>
            {it.icon}{it.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
