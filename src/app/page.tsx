import Link from "next/link";
import { publicSections, featuredSites, recentlyAdded, sectionById, totalSites, codingSites, visibleSites } from "../lib/catalog";
import { SiteGrid, SiteCard } from "../components/SiteCard";
import { HeroSearch } from "../components/HeroSearch";
import { TrendingSection } from "../components/TrendingSection";
import { T } from "../components/LangProvider";
import { LockIcon, SparkleIcon, CompassIcon, DiceIcon, BookIcon, ChatIcon, CodeIcon } from "../components/Icons";

const SECTION_ICONS: Record<string, React.ReactNode> = {
  ai: <SparkleIcon size={20} />, movies: <CompassIcon size={20} />, music: <CompassIcon size={20} />,
};

export default function Home() {
  const sections = publicSections(false);
  const featured = featuredSites(false);
  const recent = recentlyAdded(false);
  const ai = sectionById.get("ai")?.sites.slice(0, 6) ?? [];
  const popular = ["ChatGPT", "YouTube", "MangaDex", "Royal Road", "Spotify", "GitHub"];
  return (
    <div className="space-y-16 pt-6">
      {/* Hero — the beams are a child layer, never the section itself:
        *  the old `hero-beams` class on the section set pointer-events: none
        *  on the whole hero, which made the Search button and recent-search
        *  controls untappable on phones. */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] px-4 py-14 text-center">
        <div className="hero-beams" aria-hidden="true" />
        <div className="relative flex flex-col items-center gap-5">
          <h1 className="max-w-3xl text-4xl font-black leading-tight tracking-tight text-[var(--text)] sm:text-5xl">
            <T k="heroTitle" />
          </h1>
          <p className="max-w-xl text-[var(--muted)]"><T k="heroSubtitle" /></p>
          <HeroSearch />
          <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
            <span className="text-[var(--muted)]"><T k="popular" />:</span>
            {popular.map((name) => (
              <Link key={name} href={`/search?q=${encodeURIComponent(name)}`} className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1 text-[var(--text)] hover:border-[var(--accent)]">{name}</Link>
            ))}
          </div>
          <Link href="/nyra" className="btn-ghost mt-1 inline-flex items-center gap-2 px-4 py-2 text-sm">
            <ChatIcon size={16} /> <T k="meetNyra" />
          </Link>
          <p className="text-xs text-[var(--muted)]">{totalSites} websites · 21 sections · Made by AJ</p>
        </div>
      </section>

      {/* Explore Categories */}
      <section id="categories" aria-label="Categories">
        <h2 className="mb-1 text-2xl font-bold text-[var(--text)]"><T k="categories" /></h2>
        <p className="mb-5 text-sm text-[var(--muted)]">Browse every section. Adults Only stays locked until you unlock it for this visit.</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {sections.map((s) => (
            <Link key={s.id} href={`/category/${s.id}`} className="card group p-4">
              <span className="mb-2 inline-flex text-[var(--accent)]">{SECTION_ICONS[s.id] ?? <BookIcon size={20} />}</span>
              <span className="block font-semibold text-[var(--text)] group-hover:text-[var(--accent)]">{s.title}</span>
              <span className="mt-0.5 block text-xs text-[var(--muted)]">{`${s.sites.length} sites`}</span>
              <span className="mt-1 block text-xs text-[var(--muted)] line-clamp-2">{s.blurb}</span>
            </Link>
          ))}
          <Link href="/category/coding" className="card group p-4">
            <span className="mb-2 inline-flex text-[var(--accent)]"><CodeIcon size={20} /></span>
            <span className="block font-semibold text-[var(--text)] group-hover:text-[var(--accent)]">Coding</span>
            <span className="mt-0.5 block text-xs text-[var(--muted)]">{`${codingSites.length} sites`}</span>
            <span className="mt-1 block text-xs text-[var(--muted)] line-clamp-2">A curated collection for developers — chat and code assistants, learning platforms, and dev tools.</span>
          </Link>
          <Link href="/category/adult" className="card group p-4">
            <span className="mb-2 inline-flex text-red-400"><LockIcon size={20} /></span>
            <span className="block font-semibold text-[var(--text)] group-hover:text-[var(--accent)]">Adults Only</span>
            <span className="mt-0.5 block text-xs text-[var(--muted)]">18+ · Locked</span>
            <span className="mt-1 block text-xs text-[var(--muted)] line-clamp-2">Adult websites, hidden until you unlock them for this visit.</span>
          </Link>
        </div>
      </section>

      {/* Featured Websites */}
      <section aria-label="Featured">
        <h2 className="mb-5 text-2xl font-bold text-[var(--text)]"><T k="featured" /></h2>
        <SiteGrid sites={featured.slice(0, 6)} />
      </section>

      {/* Discover AI */}
      <section aria-label="Discover AI">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-[var(--text)]"><T k="discoverAi" /></h2>
            <p className="text-sm text-[var(--muted)]">Chat, write, code and create with AI tools.</p>
          </div>
          <Link href="/category/ai" className="btn-ghost shrink-0 px-3 py-1.5 text-sm">See all AI tools</Link>
        </div>
        <SiteGrid sites={ai} />
      </section>

      {/* Meet NYRA */}
      <section aria-label="Meet NYRA" className="card flex flex-col items-center gap-5 p-8 text-center sm:flex-row sm:text-left">
        <div className="nyra-orb" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h2 className="text-2xl font-bold text-[var(--text)]">Meet NYRA</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            NYRA is NexLume&apos;s assistant. Ask for a website, a song, or the latest news — she
            remembers how you talk to her, and her mood shows in her tone. She only ever recommends
            real sites from the NexLume catalog.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/nyra" className="btn-primary px-4 py-2 text-sm"><ChatIcon size={15} /> <T k="chatWithNyra" /></Link>
            <Link href="/discover" className="btn-ghost px-4 py-2 text-sm"><DiceIcon size={15} /> <T k="surpriseMe" /></Link>
          </div>
        </div>
      </section>

      {/* Trending Now */}
      <TrendingSection featured={featured} all={visibleSites(false)} />

      {/* Recently Added */}
      <section aria-label="Recently added">
        <h2 className="mb-1 text-2xl font-bold text-[var(--text)]"><T k="recentlyAdded" /></h2>
        <p className="mb-5 text-sm text-[var(--muted)]">The newest sites added to NexLume.</p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {recent.map((s) => <SiteCard key={s.slug} site={s} />)}
        </div>
      </section>
    </div>
  );
}
