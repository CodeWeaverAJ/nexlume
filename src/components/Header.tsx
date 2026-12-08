"use client";
import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang, LANGS } from "./LangProvider";
import { currentSession, currentDisplayName, signOut, type Session } from "../lib/auth";
import { CompassIcon, GridIcon, SparkleIcon, TrendIcon, BookmarkIcon, UserIcon, SunIcon, MoonIcon, HomeIcon, DiceIcon, MenuIcon, XIcon, ChevronRightIcon, BookIcon, NexMark, ChatIcon, GlobeIcon } from "./Icons";
import { SectionIcon } from "./SectionIcon";

type GroupMeta = { id: string; title: string; blurb: string; icon: string; children: { id: string; title: string; blurb: string; count: number; locked?: boolean }[] };

export function Header() {
  const { t, lang, setLangCode, theme, toggleTheme } = useLang();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuLevel, setMenuLevel] = useState<"root" | "categories" | "group">("root");
  const [activeGroup, setActiveGroup] = useState<GroupMeta | null>(null);
  const [langOpen, setLangOpen] = useState(false);
  const [groups, setGroups] = useState<GroupMeta[]>([]);
  // Signed-in state lives in state, not in a render-time read: the
  // server renders signed-out, so reading the session during the first
  // render made the two disagree ("Sign in" vs the avatar ring), which
  // React logs as a hydration error for every signed-in visitor, on
  // every page. It refreshes on navigation — the same moment the old
  // render-time read refreshed — and on sign-out in the menu.
  const [session, setSession] = useState<Session | null>(null);
  const signedIn = Boolean(session);
  useEffect(() => { setSession(currentSession()); }, [pathname]);

  // Close the menu on every navigation.
  useEffect(() => { setMenuOpen(false); setMenuLevel("root"); setActiveGroup(null); setLangOpen(false); }, [pathname]);
  // Tell the floating NYRA button to hide while the phone menu is open
  // (canonical: the launcher is not shown while the menu is open).
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("nexlume:menu", { detail: { open: menuOpen } }));
  }, [menuOpen]);
  // Load the group list once, the first time the menu opens.
  useEffect(() => {
    if (!menuOpen || groups.length > 0) return;
    fetch("/api/catalog?meta=1")
      .then((r) => r.json())
      .then((d) => { setGroups(d.groups ?? []); })
      .catch(() => {});
  }, [menuOpen, groups.length]);

  // Canonical desktop nav: bold, dim, active = white + accent underline.
  const link = (href: string, label: string, icon: ReactNode) => (
    <Link key={href} href={href} className={`flex items-center gap-1.5 px-2 py-1.5 text-sm font-bold ${pathname === href ? "text-white underline decoration-[var(--accent)] decoration-2 underline-offset-8" : "text-[var(--dim)] hover:text-[var(--text)]"}`}>
      {icon}<span className="hidden lg:inline">{label}</span>
    </Link>
  );
  const menuItem = (href: string, label: string, icon: ReactNode, sub?: string) => (
    <Link key={href} href={href} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[var(--text)] hover:bg-[var(--surface2)]">
      <span className="text-[var(--accent)]">{icon}</span>
      <span className="min-w-0 flex-1 font-semibold">{label}</span>
      {sub && <span className="shrink-0 text-xs text-[var(--muted)]">{sub}</span>}
    </Link>
  );
  // No site header at all on the Freya chat page: like ChatGPT/Claude
  // it gets only its own slim chat header (back + orb + "Freya") — the
  // full header was a whole extra section eating space. Every other
  // page keeps the header.
  if (pathname === "/freya" || pathname === "/nyra") return null;
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--nav)] backdrop-blur">
      <div className="mx-auto flex h-[60px] min-w-0 max-w-[1200px] items-center gap-1 px-3 sm:gap-2 sm:px-4 lg:h-[72px]">
        {/* Hamburger — mobile only, a small plain control, not a big
          * bordered circle: the old 40px ring was bigger than the logo
          * and read as a floating button. */}
        <button
          type="button"
          onClick={() => { setMenuOpen((v) => !v); setMenuLevel("root"); }}
          aria-label={menuOpen ? "Close menu" : "Menu"}
          aria-expanded={menuOpen}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--surface2)] hover:text-[var(--text)] md:hidden"
        >
          {menuOpen ? <XIcon size={18} /> : <MenuIcon size={18} />}
        </button>
        <Link href="/" className="flex min-w-0 shrink-0 items-center gap-2">
          <NexMark size={30} />
          <span className="font-display truncate text-[15px] font-black uppercase tracking-[0.05em] text-[var(--text)] sm:text-xl">Nexlume</span>
        </Link>
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {link("/discover", t("discover"), <CompassIcon size={16} />)}
          {link("/categories", t("categories"), <GridIcon size={16} />)}
          {link("/category/ai", t("aiTools"), <SparkleIcon size={16} />)}
          {link("/trending", t("trending"), <TrendIcon size={16} />)}
          {link("/ludo", t("ludo"), <DiceIcon size={16} />)}
          {link("/bookmarks", t("bookmarks"), <BookmarkIcon size={16} />)}
        </nav>
        {/* Right-side controls live in the bar on every size again —
          * the 7da89ad move into the hamburger was only ever meant
          * for the Freya page, and the homepage bar looked unfinished
          * with the right half empty. Slim on phones (small gaps,
          * compact controls) so the bar breathes at 390px instead of
          * looking forcefully filled — the language control is a
          * globe + 2-letter code opening a dropdown, never the
          * truncated "E…" select. The gap is a real 8px now: at
          * gap-0.5 (2px) the four controls touched and AJ's phone
          * read them as one attached block. */}
        <div className="ml-auto flex min-w-0 items-center gap-2 sm:gap-2.5">
          <div className="relative shrink-0">
            <button type="button" onClick={() => setLangOpen((v) => !v)} aria-label={t("language")} aria-expanded={langOpen}
              className="flex items-center gap-1 rounded-full border border-[var(--border)] px-2 py-1.5 text-xs font-bold text-[var(--text)] hover:bg-[var(--surface2)]">
              <GlobeIcon size={14} /><span className="uppercase">{lang}</span>
            </button>
            {langOpen && (
              <>
                <button type="button" aria-label="Close language menu" className="fixed inset-0 z-40 cursor-default" onClick={() => setLangOpen(false)} />
                <div className="absolute right-0 top-full z-50 mt-2 w-44 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] py-1 shadow-xl">
                  {LANGS.map((l) => (
                    <button key={l.code} type="button" onClick={() => { setLangCode(l.code as never); setLangOpen(false); }}
                      className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-[var(--surface2)] ${l.code === lang ? "font-bold text-[var(--accent)]" : "text-[var(--text)]"}`}>
                      <span>{l.label}</span>
                      {l.code === lang && <span aria-hidden="true">✓</span>}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
          <button type="button" onClick={toggleTheme} aria-label={theme === "dark" ? t("lightMode") : t("darkMode")}
            className="shrink-0 rounded-full border border-[var(--border)] p-1.5 text-[var(--muted)] hover:text-[var(--text)]">
            {theme === "dark" ? <SunIcon size={15} /> : <MoonIcon size={15} />}
          </button>
          <Link href="/freya" className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--lavender)] px-2 py-1.5 text-xs font-extrabold text-black md:px-3 md:text-sm">
            <ChatIcon size={18} /> <span className="max-[420px]:hidden">Freya</span>
          </Link>
          {signedIn ? (
            <Link href="/profile" aria-label={t("profile")} title={session?.email ?? ""}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-sm font-black text-white">
              {(session?.email ?? "A").charAt(0).toUpperCase()}
            </Link>
          ) : (
            <Link href="/profile" className="font-display shrink-0 rounded-xl border border-[var(--accent)] px-2 py-1.5 text-xs font-extrabold text-[var(--text)] hover:bg-[var(--accent-soft)] sm:px-3 sm:text-sm">
              {t("signIn")}
            </Link>
          )}
        </div>
      </div>

      {/* Mobile menu — drill-down panel, grouped into Navigate /
        * Settings with a footer, and full viewport height so it reads
        * as a designed sheet instead of a short list ending in bare
        * black. Theme + language stay in the menu too (they are
        * settings as well as bar controls now) — neither navigates,
        * so the menu stays open after using them. */}
      {menuOpen && (
        <div className="flex max-h-[calc(100dvh-60px)] min-h-[calc(100dvh-60px)] flex-col overflow-y-auto border-t border-[var(--border)] bg-[var(--bg)] px-3 pb-[calc(52px+env(safe-area-inset-bottom)+16px)] pt-3 md:hidden">
          {menuLevel === "root" ? (
            <>
              <div className="flex flex-col gap-0.5">
                {signedIn && (
                  <div className="mb-1 flex items-center justify-between gap-3 rounded-xl bg-[var(--surface)] px-3 py-2.5">
                    <span className="min-w-0 truncate text-sm text-[var(--muted)]">Signed in as <b className="text-[var(--text)]">{session?.email}</b></span>
                    <button type="button" onClick={() => { signOut(); setSession(null); setMenuOpen(false); }} className="shrink-0 text-sm font-semibold text-[var(--accent)]">Sign out</button>
                  </div>
                )}
                <p className="px-3 pb-1 pt-1 text-[11px] font-extrabold uppercase tracking-wider text-[var(--faint)]">Navigate</p>
                {menuItem("/", t("home"), <HomeIcon size={18} />)}
                {menuItem("/discover", t("discover"), <CompassIcon size={18} />)}
                <button type="button" onClick={() => setMenuLevel("categories")} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[var(--text)] hover:bg-[var(--surface2)]">
                  <span className="text-[var(--accent)]"><GridIcon size={18} /></span>
                  <span className="min-w-0 flex-1 font-semibold">{t("categories")}</span>
                  <ChevronRightIcon size={16} className="text-[var(--muted)]" />
                </button>
                {menuItem("/category/ai", t("aiTools"), <SparkleIcon size={18} />)}
                {menuItem("/trending", t("trending"), <TrendIcon size={18} />)}
                {menuItem("/ludo", t("ludo"), <DiceIcon size={18} />)}
                {menuItem("/bookmarks", t("bookmarks"), <BookmarkIcon size={18} />)}
                {menuItem("/freya", t("chatWithNyra"), <ChatIcon size={18} />)}
                {menuItem("/suggest", t("suggestSite"), <BookIcon size={18} />)}
                {menuItem("/profile", signedIn ? t("profile") : t("signIn"), <UserIcon size={18} />)}
                <p className="px-3 pb-1 pt-3 text-[11px] font-extrabold uppercase tracking-wider text-[var(--faint)]">Settings</p>
                <button type="button" onClick={toggleTheme} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[var(--text)] hover:bg-[var(--surface2)]">
                  <span className="text-[var(--accent)]">{theme === "dark" ? <SunIcon size={18} /> : <MoonIcon size={18} />}</span>
                  <span className="min-w-0 flex-1 font-semibold">{theme === "dark" ? t("lightMode") : t("darkMode")}</span>
                </button>
                <div className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[var(--text)]">
                  <span className="text-[var(--accent)]"><GlobeIcon size={18} /></span>
                  <span className="min-w-0 flex-1 font-semibold">{t("language")}</span>
                  <select aria-label={t("language")} value={lang} onChange={(e) => setLangCode(e.target.value as never)}
                    className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 text-sm text-[var(--text)]">
                    {LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
                  </select>
                </div>
              </div>
              <div className="mt-auto border-t border-[var(--border)] px-3 pb-1 pt-4">
                <div className="flex items-center gap-4 text-sm font-semibold text-[var(--muted)]">
                  <Link href="/about" className="hover:text-[var(--text)]">About</Link>
                  <Link href="/privacy" className="hover:text-[var(--text)]">Privacy</Link>
                  <Link href="/terms" className="hover:text-[var(--text)]">Terms</Link>
                </div>
                <p className="mt-2 text-xs text-[var(--faint)]">Made by AJ · NexLume</p>
              </div>
            </>
          ) : menuLevel === "categories" ? (
            <div className="flex flex-col gap-0.5">
              <button type="button" onClick={() => setMenuLevel("root")} className="mb-1 flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-[var(--accent)] hover:bg-[var(--surface2)]">
                ← {t("categories")}
              </button>
              {groups.length === 0 && <p className="px-3 py-2 text-sm text-[var(--muted)]">Loading…</p>}
              {groups.map((g) => {
                const total = g.children.reduce((n, c) => n + c.count, 0);
                if (g.id === "adult") {
                  return menuItem("/category/adult", g.title, <SectionIcon id={g.icon} size={18} />, `${total} sites · 18+`);
                }
                return (
                  <button key={g.id} type="button" onClick={() => { setActiveGroup(g); setMenuLevel("group"); }}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[var(--text)] hover:bg-[var(--surface2)]">
                    <span className="text-[var(--accent)]"><SectionIcon id={g.icon} size={18} /></span>
                    <span className="min-w-0 flex-1 font-semibold">{g.title}</span>
                    <span className="shrink-0 text-xs text-[var(--muted)]">{total} sites</span>
                    <ChevronRightIcon size={16} className="text-[var(--muted)]" />
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col gap-0.5">
              <button type="button" onClick={() => setMenuLevel("categories")} className="mb-1 flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-[var(--accent)] hover:bg-[var(--surface2)]">
                ← {activeGroup?.title ?? t("categories")}
              </button>
              {activeGroup && menuItem(`/group/${activeGroup.id}`, `All in ${activeGroup.title}`, <SectionIcon id={activeGroup.icon} size={18} />, `${activeGroup.children.reduce((n, c) => n + c.count, 0)} sites`)}
              {activeGroup?.children.map((c) => menuItem(`/category/${c.id}`, c.title, <SectionIcon id={c.id} size={18} />, `${c.count} sites`))}
            </div>
          )}
        </div>
      )}
    </header>
  );
}

export function MobileNav() {
  const { t } = useLang();
  const pathname = usePathname();
  // No bottom tab bar on the Freya chat page: it is full-screen, and
  // the tabs just eat space there (they are also hidden while the
  // keyboard is open, via .kb-open). Every other page keeps them.
  if (pathname === "/freya" || pathname === "/nyra") return null;
  // Same hydration rule as the header above: the server renders the
  // signed-out fifth tab ("Sign in"), so the signed-in label must load
  // after mount, not during the first render.
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => { setSignedIn(Boolean(currentSession())); }, [pathname]);
  // Canonical fifth tab: the display name when signed in, else "Sign in".
  const [displayName, setDisplayName] = useState<string | null>(null);
  useEffect(() => { if (signedIn) currentDisplayName().then(setDisplayName); }, [signedIn, pathname]);
  const items = [
    { href: "/", label: t("home"), icon: <HomeIcon size={20} /> },
    { href: "/discover", label: t("discover"), icon: <CompassIcon size={20} /> },
    { href: "/categories", label: t("categories"), icon: <GridIcon size={20} /> },
    { href: "/ludo", label: t("ludo"), icon: <DiceIcon size={20} /> },
    { href: "/profile", label: signedIn ? (displayName ?? t("profile")) : t("signIn"), icon: <UserIcon size={20} /> },
  ];
  return (
    <nav className="mobile-nav fixed inset-x-0 bottom-0 z-40 h-[52px] border-t border-[var(--border)] bg-[var(--bg)]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" aria-label="Mobile">
      <div className="grid h-full grid-cols-5">
        {items.map((it) => (
          <Link key={it.href} href={it.href} className={`flex min-w-0 flex-col items-center justify-center gap-0.5 px-1 text-[11px] ${pathname === it.href ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "text-[var(--muted)]"}`}>
            {it.icon}<span className="truncate">{it.label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
