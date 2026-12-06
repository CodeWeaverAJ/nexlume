"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang, LANGS } from "./LangProvider";
import { currentSession, currentDisplayName, signOut } from "../lib/auth";
import { NexMark, GlobeIcon, ChevronRightIcon } from "./Icons";

/** Canonical footer — NOT rendered on the Suggest, Auth or NYRA pages.
 *  Top to bottom: NYRA 24/7 support card, brand block, 2-column link
 *  grid (Discover / Platform / Resources / Legal), "Good to know" row,
 *  language bar, honest-about line, and the copyright bar
 *  "© {year} NEXLUME · {n} sites, one search." / "Made by AJ". */
export function Footer() {
  const { lang } = useLang();
  const pathname = usePathname();
  const [email, setEmail] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [total, setTotal] = useState<number | null>(null);

  useEffect(() => {
    const s = currentSession();
    setEmail(s?.email ?? null);
    if (s) currentDisplayName().then(setDisplayName);
    fetch("/api/catalog")
      .then((r) => r.json())
      .then((d) => {
        const secs = (d.sections ?? []) as { id: string; count: number }[];
        // Coding is a curated collection drawn from other sections — its
        // count must not be added twice.
        setTotal(secs.filter((x) => x.id !== "coding").reduce((a, x) => a + x.count, 0));
      })
      .catch(() => {});
  }, [pathname]);

  // No footer on the Suggest, Auth or NYRA pages (canonical).
  if (pathname === "/suggest" || pathname === "/profile" || pathname === "/freya" || pathname === "/nyra") return null;

  const langEntry = LANGS.find((l) => l.code === lang) ?? LANGS[0];
  const year = new Date().getFullYear();

  const col = (heading: string, links: React.ReactNode) => (
    <div>
      <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--faint)]">{heading}</h3>
      <div className="mt-2.5 space-y-2 text-sm font-bold text-[var(--muted)]">{links}</div>
    </div>
  );
  const flink = (href: string, label: string) => (
    <Link key={label} href={href} className="block hover:text-[var(--text)]">{label}</Link>
  );

  return (
    // Bottom padding on phones so the fixed mobile nav never covers the links.
    <footer className="mt-14 border-t border-[var(--border)] pb-[180px] md:pb-8 lg:mt-[72px]">{/* 180px: same clearance as <main> — the floating Freya button's top edge sits 150px above the viewport bottom at phone width, so the footer's last links must clear it too. */}
      <div className="mx-auto max-w-[1200px] px-4 pt-8">
        {/* NYRA 24/7 support card */}
        <div className="mb-10 flex items-center gap-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_1px_2px_rgb(4_2_12/0.5),0_10px_28px_-14px_rgb(4_2_12/0.75)] sm:p-6">
          <div className="nyra-orb shrink-0" style={{ width: 56, height: 56 }} aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-lg font-extrabold text-[var(--text)] sm:text-xl">
              Talk to Freya <span className="ml-1 rounded-md bg-[var(--accent)] px-1.5 py-0.5 align-middle text-xs font-black text-white">24/7</span>
            </p>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Questions, or can&apos;t find a site? Freya knows the whole catalog and can check the live web — ask her any time.
            </p>
            <Link href="/freya" className="btn-primary mt-3 inline-flex min-h-11 items-center px-4 text-sm">Chat</Link>
          </div>
        </div>

        {/* Brand block */}
        <div className="max-w-md">
          <p className="flex items-center gap-2">
            <NexMark size={30} />
            <span className="font-display text-lg font-black tracking-[0.06em] text-[var(--text)]">NEXLUME</span>
          </p>
          <p className="brand-gradient mt-2 text-sm font-extrabold">Explore Beyond Limits.</p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            A finder, not a host — every button opens the real site in full. All sites listed are free to open;
            some offer optional paid upgrades — the Free only filter on each category page hides the stores and paid-first sites.
          </p>
        </div>

        {/* Link grid */}
        <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-10 lg:gap-x-10">
          {col("Discover", (<>
            {flink("/", "All Websites")}
            {flink("/categories", "Categories")}
            {flink("/trending", "Trending")}
            {flink("/ludo", "Ludo Discovery")}
            {flink("/bookmarks", "Bookmarks")}
          </>))}
          {col("Platform", (<>
            {flink("/category/ai", "AI Tools")}
            {flink("/freya", "Freya")}
            {email ? (
              <button key="signout" type="button" onClick={() => { signOut(); setEmail(null); setDisplayName(null); }} className="block text-left hover:text-[var(--text)]">
                Sign out ({email})
              </button>
            ) : flink("/profile", "Sign in")}
          </>))}
          {col("Resources", (<>
            {flink("/suggest", "Suggest a Website")}
            {flink("/suggest", "Report a Website")}
            {flink("/about", "About Us")}
            {flink("/contact", "Contact")}
          </>))}
          {col("Legal", (<>
            {flink("/privacy", "Privacy Policy")}
            {flink("/terms", "Terms of Service")}
            {flink("/content-guidelines", "Content Guidelines")}
          </>))}
        </div>

        {/* Good to know */}
        <div className="mt-10">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--faint)]">Good to know</h3>
          <ul className="mt-2.5 space-y-1.5 text-sm text-[var(--muted)]">
            <li>{email ? `Bookmarks are saved to your account — ${email}.` : "Sign in and your bookmarks save to your email account; guest bookmarks carry over when you do."}</li>
            <li>Freya chats are saved in NexLume — here when you return.</li>
            <li>Adults Only (18+) is locked until you confirm your age.</li>
          </ul>
        </div>

        {/* Language bar */}
        <Link href="/languages" className="mt-10 flex min-h-14 w-full items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 shadow-[0_1px_2px_rgb(4_2_12/0.5),0_10px_28px_-14px_rgb(4_2_12/0.75)]">
          <span className="text-[var(--accent)]"><GlobeIcon size={22} /></span>
          <span className="font-display flex-1 text-base font-extrabold text-[var(--text)]">
            Language: {langEntry.label}
            {langEntry.code !== "en" && <span className="ml-2 font-body text-sm font-normal text-[var(--muted)]">English</span>}
          </span>
          <ChevronRightIcon size={18} className="rotate-90 text-[var(--muted)]" />
        </Link>

        {/* Honest-about row */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <p className="min-w-0 flex-1 basis-64 text-sm text-[var(--muted)]">
            NexLume is a personal project by AJ — a hand-picked directory of the web&apos;s most useful sites, with Freya to help you find the right one fast. It links out to the real sites; it hosts nothing itself.
          </p>
          <span className="rounded-md bg-[#dc2626] px-1.5 py-0.5 text-xs font-black text-white">18+</span>
          <span className="text-sm font-bold text-[var(--muted)]">Adults Only — locked until you confirm you are 18 or older.</span>
        </div>

        {/* Bottom bar */}
        <div className="mt-6 flex flex-wrap justify-between gap-2 border-t border-[var(--border)] pt-4 text-sm text-[var(--faint)]">
          <p>
            <span className="font-display font-extrabold tracking-[0.04em]">© {year} NEXLUME</span>
            {total !== null && <span> · {total} sites, one search.</span>}
          </p>
          <p>Made by AJ</p>
        </div>
      </div>
    </footer>
  );
}
