export default function AboutPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-6">
      <h1 className="text-3xl font-black text-[var(--text)]">About NexLume</h1>
      <p className="text-[var(--muted)]">
        NexLume is a personal discovery site made by AJ. It collects 147 hand-picked websites —
        movies, AI tools, novels, manga, manhwa, music, games, learning and more — in one place,
        so you can find something worth opening instead of scrolling a search engine.
      </p>
      <p className="text-[var(--muted)]">
        Every site listed is a real website that AJ or the NexLume catalog has checked. There are no
        fake ratings, no invented visitor counts, and no paid placements. &ldquo;Free&rdquo; and
        &ldquo;Paid&rdquo; labels come from the catalog itself.
      </p>
      <p className="text-[var(--muted)]">
        NYRA is the site&apos;s assistant. She only recommends sites from this catalog and never invents links.
        The Adults Only section is locked behind an 18+ honesty gate that resets every visit.
      </p>
      <p className="text-[var(--muted)]">Made by AJ · © 2026 NEXLUME · EXPLORE BEYOND LIMITS</p>
    </div>
  );
}
