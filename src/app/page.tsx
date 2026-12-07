import Link from "next/link";
import { publicSections, featuredSites, recentlyAdded, sectionById, codingSites, trendingSites, USE_CASES } from "../lib/catalog";
import { SiteGrid, SiteCard } from "../components/SiteCard";
import { HeroSearch } from "../components/HeroSearch";
import { TrendingSection } from "../components/TrendingSection";
import { DailyDiscovery } from "../components/DailyDiscovery";
import { DiceRoller } from "../components/DiceRoller";
import { SectionDice } from "../components/SectionDice";
import { HeroShowcase } from "../components/HeroShowcase";
import { ProgressStrip } from "../components/ProgressStrip";
import { Reveal } from "../components/Reveal";
import { Aurora } from "../components/Aurora";
import { Starfield } from "../components/Starfield";
import { CursorGlow } from "../components/CursorGlow";
import { Magnetic } from "../components/Magnetic";
import { T } from "../components/LangProvider";
import { LockIcon, SparkleIcon, CompassIcon, DiceIcon, BookIcon, CodeIcon, NexMark, StarIcon, BotIcon, TrendIcon, ClockIcon, GridIcon, GradIcon, FilmIcon } from "../components/Icons";
import { SectionIcon } from "../components/SectionIcon";

const USE_CASE_ICONS: Record<string, React.ReactNode> = {
  sparkle: <SparkleIcon size={22} />, grad: <GradIcon size={22} />, code: <CodeIcon size={22} />,
  film: <FilmIcon size={22} />, trend: <TrendIcon size={22} />, book: <BookIcon size={22} />,
};

/** BackgroundBeams — the original hero's 6 SVG beams (violet + cyan
 *  gradients, dash animation 15–24s); on phones only the first 3 show. */
function HeroBeams() {
  const beams: { d: string; g: string; w: number; dur: number; extra?: string }[] = [
    { d: "M-20 70 C 240 10, 480 150, 760 70 S 1120 130, 1240 60", g: "url(#beam-violet)", w: 1.6, dur: 15 },
    { d: "M-20 150 C 260 90, 520 210, 800 140 S 1140 200, 1240 140", g: "url(#beam-cyan)", w: 1.3, dur: 19 },
    { d: "M-20 230 C 280 170, 540 290, 820 220 S 1160 280, 1240 220", g: "url(#beam-violet)", w: 1.5, dur: 22 },
    { d: "M-20 310 C 300 250, 560 360, 840 300 S 1180 350, 1240 300", g: "url(#beam-cyan)", w: 1.1, dur: 17, extra: "hidden sm:block" },
    { d: "M-20 380 C 320 330, 580 410, 860 360 S 1180 400, 1240 370", g: "url(#beam-violet)", w: 1.4, dur: 24, extra: "hidden sm:block" },
    { d: "M-20 30 C 220 90, 500 0, 780 50 S 1100 10, 1240 40", g: "url(#beam-cyan)", w: 1.2, dur: 21, extra: "hidden sm:block" },
  ];
  return (
    <div className="hero-beams" aria-hidden="true">
      <svg viewBox="0 0 1200 420" preserveAspectRatio="none" fill="none">
        <defs>
          <linearGradient id="beam-violet" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#8b5cf6" />
            <stop offset="1" stopColor="#c084fc" />
          </linearGradient>
          <linearGradient id="beam-cyan" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#22d3ee" />
            <stop offset="1" stopColor="#8b5cf6" />
          </linearGradient>
        </defs>
        {beams.map((b, i) => (
          <path key={i} d={b.d} stroke={b.g} strokeWidth={b.w} className={b.extra ?? ""} style={{ animationDuration: `${b.dur}s` }} />
        ))}
      </svg>
    </div>
  );
}

/** Canonical section heading: 22px stroke glyph + Archivo extrabold h2. */
function SectionHeading({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <h2 className="font-display flex items-center gap-2 text-2xl font-extrabold text-[var(--text)]">
      <span className="text-[var(--accent)]">{icon}</span>{children}
    </h2>
  );
}

export default function Home() {
  const sections = publicSections(false);
  const featured = featuredSites(false);
  const recent = recentlyAdded(false);
  const ai = sectionById.get("ai")?.sites.slice(0, 6) ?? [];
  const trending = trendingSites(false).map((t) => ({
    ...t,
    sectionTitle: sectionById.get(t.site.sectionId)?.title ?? t.site.sectionId,
  }));
  return (
    <div className="space-y-12 pt-8 lg:space-y-[72px] lg:pt-10">
      {/* Hero — centred, no card: radial violet wash + beams behind.
        *  Deliberately NO overflow-hidden here: it clipped the search
        *  dropdown at the hero's bottom edge (only a header sliver
        *  showed). The glow and beams clip themselves (absolute inset-0
        *  with their own overflow hidden), so nothing else needs it. */}
      <section className="relative px-4 py-10 text-center">
        <div className="hero-glow" aria-hidden="true" />
        {/* Futuristic sky: living aurora ribbons + twinkling stars
          * behind the hero, with the roaming beams on top of them.
          * A soft radial light follows the pointer on desktop only. */}
        <Aurora />
        <Starfield />
        <CursorGlow />
        <HeroBeams />
        <div className="relative flex flex-col items-center gap-5">
          {/* The big NexMark is back above the headline — AJ asked for
            * it: ce9b8f7 removed it as a duplicate of the header mark,
            * but the hero felt bare without the NEXLUME show. The
            * headline keeps its word-spacing so the words stay apart. */}
          <NexMark size={54} />
          <h1 className="font-display brand-gradient max-w-3xl text-[38px] font-black leading-tight tracking-tight [word-spacing:0.18em] sm:text-5xl lg:text-[56px]">
            <T k="heroTitle" />
          </h1>
          <p className="max-w-xl text-[var(--muted)]"><T k="heroSubtitle" /></p>
          <HeroSearch />
          <HeroShowcase />
        </div>
      </section>

      {/* Surprise Me */}
      <section aria-label="Surprise me">
        <div className="mb-5 flex justify-center">
          <SectionHeading icon={<DiceIcon size={22} />}><T k="surpriseMe" /></SectionHeading>
        </div>
        <DiceRoller />
      </section>

      {/* Your progress: streak, XP + level, closest collection. */}
      <ProgressStrip />

      {/* Daily Discovery */}
      <Reveal><DailyDiscovery /></Reveal>

      {/* Explore Categories */}
      <Reveal><section id="categories" aria-label="Categories">
        <div className="mb-1"><SectionHeading icon={<GridIcon size={22} />}><T k="categories" /></SectionHeading></div>
        <p className="mb-5 text-sm text-[var(--muted)]">Browse every section. Adults Only stays locked until you unlock it for this visit.</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {sections.map((s) => (
            <Link key={s.id} href={`/category/${s.id}`} className="card card-hover group p-4">
            <span className="mb-2 inline-flex text-[var(--accent)]"><SectionIcon id={s.id} size={20} /></span>
              <span className="block font-semibold text-[var(--text)] group-hover:text-[var(--accent)]">{s.title}</span>
              <span className="mt-0.5 block text-xs text-[var(--muted)]">{`${s.sites.length} sites`}</span>
              <span className="mt-1 block text-xs text-[var(--muted)] line-clamp-2">{s.blurb}</span>
            </Link>
          ))}
          <Link href="/category/coding" className="card card-hover group p-4">
            <span className="mb-2 inline-flex text-[var(--accent)]"><CodeIcon size={20} /></span>
            <span className="block font-semibold text-[var(--text)] group-hover:text-[var(--accent)]">Coding</span>
            <span className="mt-0.5 block text-xs text-[var(--muted)]">{`${codingSites.length} sites`}</span>
            <span className="mt-1 block text-xs text-[var(--muted)] line-clamp-2">A curated collection for developers — chat and code assistants, learning platforms, and dev tools.</span>
          </Link>
          <Link href="/category/adult" className="card card-hover group p-4">
            <span className="mb-2 inline-flex text-red-400"><LockIcon size={20} /></span>
            <span className="block font-semibold text-[var(--text)] group-hover:text-[var(--accent)]">Adults Only</span>
            <span className="mt-0.5 block text-xs text-[var(--muted)]">18+ · Locked</span>
            <span className="mt-1 block text-xs text-[var(--muted)] line-clamp-2">Adult websites, hidden until you unlock them for this visit.</span>
          </Link>
        </div>
      </section></Reveal>

      {/* Featured Websites */}
      <Reveal><section aria-label="Featured">
        <div className="mb-5"><SectionHeading icon={<StarIcon size={22} />}><T k="featured" /></SectionHeading></div>
        <SiteGrid sites={featured.slice(0, 6)} tilt />
      </section></Reveal>

      {/* Discover AI */}
      <Reveal><section aria-label="Discover AI">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <SectionHeading icon={<BotIcon size={22} />}><T k="discoverAi" /></SectionHeading>
            <p className="mt-1 text-sm text-[var(--muted)]">Chat, write, code and create with AI tools.</p>
          </div>
          <Link href="/category/ai" className="btn-ghost shrink-0 px-3 py-1.5 text-sm">See all AI tools</Link>
        </div>
        <SiteGrid sites={ai} />
      </section></Reveal>

      {/* Use cases */}
      <Reveal><section aria-label="Use cases">
        <div className="mb-1 flex flex-wrap items-end justify-between gap-3">
          <SectionHeading icon={<CompassIcon size={22} />}>Use cases</SectionHeading>
          <Link href="/use-cases" className="text-sm font-bold text-[var(--accent)] hover:underline">All guides →</Link>
        </div>
        <p className="mb-5 text-sm text-[var(--muted)]">Not sure where to start? Pick the job — these guides list only the sites that fit it.</p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {USE_CASES.map((uc) => (
            <Link key={uc.id} href={`/use-cases/${uc.id}`} className="card card-hover p-4">
              <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                {USE_CASE_ICONS[uc.icon] ?? <CompassIcon size={22} />}
              </span>
              <span className="block text-base font-extrabold text-[var(--text)]">{uc.title}</span>
              <span className="mt-1 block text-sm text-[var(--muted)] line-clamp-2">{uc.blurb}</span>
              <span className="mt-3 block text-xs font-extrabold uppercase tracking-wider text-[var(--faint)]">{uc.sites.length} sites →</span>
            </Link>
          ))}
        </div>
      </section></Reveal>

      {/* Meet NYRA */}
      <Reveal><section aria-label="Meet Freya" className="card flex flex-col items-center gap-5 border-[var(--lavender)]/40 p-6 text-center sm:flex-row sm:text-left">
        <div className="nyra-orb" style={{ width: 84, height: 84 }} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-2xl font-extrabold text-[var(--text)]">Meet <span className="text-[var(--lavender)]">Freya</span></h2>
          <p className="mt-1 max-w-lg text-[var(--muted)]">Your intelligent companion — she has her own page now.</p>
          <Magnetic><Link href="/freya" className="font-display mt-3 inline-flex min-h-12 items-center rounded-xl bg-[var(--lavender)] px-5 font-extrabold text-black">Talk to Freya →</Link></Magnetic>
        </div>
      </section></Reveal>

      {/* Trending Now */}
      <Reveal><TrendingSection trending={trending} /></Reveal>

      {/* Recently Added — tighter spacing (mt-10) than the other sections. */}
      <Reveal><section aria-label="Recently added" className="-mt-2 lg:-mt-8">
        <div className="mb-1 flex flex-wrap items-end justify-between gap-3">
          <SectionHeading icon={<ClockIcon size={22} />}><T k="recentlyAdded" /></SectionHeading>
          <SectionDice sites={recent} label="Roll in Recently added" />
        </div>
        <p className="mb-5 text-sm text-[var(--muted)]">The newest sites added to the hub. Its dice rolls only among these new sites.</p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {recent.map((s) => <SiteCard key={s.slug} site={s} />)}
        </div>
      </section></Reveal>
    </div>
  );
}
