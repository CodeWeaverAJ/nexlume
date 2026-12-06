# NexLume — portable Next.js port

AJ's personal discovery site. 147 real sites, 21 sections, from
`src/data/catalog.json` (extracted 2026-12-02 from the live find-hub-live
artifact). Use only that data — never invent sites, ratings, visitor counts
or prices.

Brand: Midnight Purple (`#090714` bg, `#8B5CF6` violet, `#22D3EE` cyan
sparingly), tagline **EXPLORE BEYOND LIMITS**, Made by AJ, © 2026 NEXLUME.
Dark-first with a light-mode option. No emojis as icons (inline SVG only).

## Run

```bash
npm install   # package-lock.json pins the exact versions (same as ANIMYRA)
npm run dev   # http://localhost:3000
npm run build # must pass with zero errors
npm start
```

Node 20.9+ required (Next.js 16.4.6, React 19, Tailwind CSS 4, App Router).

## 18+ gate (critical)

- Adults Only is locked by default. Unlock lasts only the visit
  (`sessionStorage` flag, cleared when the tab closes). A fresh visit locks again.
- Adult site names/URLs are filtered **server-side**: `/api/catalog` and
  `/api/nyra` strip adult entries unless `adultUnlocked` is passed, and the
  adult category/detail pages render a lock panel with no adult data in the
  server payload. Client code never imports `src/lib/catalog.ts` (it contains
  the full catalog) — it reads through `/api/catalog` only.
- NYRA chat shows at most a small `18+ locked` chip in its header — no big
  warning panel in chat.

## NYRA AI — `src/app/api/nyra/route.ts`

- Request: `{ message, history[], adultUnlocked, mood, trust }`.
  Response: `{ reply, picks: Site[], media: {kind, title, url, embedUrl?, snippet?}[] }`.
- LLM only when `FREEMODEL_API_KEY` is set (Cloudflare Workers env var / secret, added later by AJ;
  never hardcode a key): POST `https://freemodel.in/v1/chat/completions`,
  model `claude-haiku-5.5`, fallback `deepseek-v4.1-flash-1017` on 429/5xx.
  Both model ids were verified live on 2026-12-02.
- **No-key mode (default) fully works**: catalog matching + template replies,
  Invidious video lookup (4s timeout, YouTube-search-link fallback) and Google
  News RSS. The chat never shows an API-key error.
- Mood/trust live in `localStorage` (rudeness lowers trust, kindness raises
  it). No mood numbers are shown in the UI — only tone changes.

## Auth — local mode

Register/login with email + password in `src/lib/auth.ts` (salted SHA-256 via
WebCrypto, 30-day session in `localStorage`). Accounts stay on this device
for now; cloud sync is coming — the UI says so honestly. Storage is an
adapter interface (`AuthStore`), so Supabase can plug in later.

## Future Supabase migration (NOT implemented — no project exists to test against)

1. Create a free Supabase project, then set in Cloudflare Workers env:
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
2. Tables (free tier is enough):
   - `profiles (id uuid pk, email text unique, display_name text, created_at timestamptz)`
   - `bookmarks (user_id uuid fk -> profiles.id, slug text, created_at timestamptz, pk (user_id, slug))`
   - `nyra_chats (id uuid pk, user_id uuid, role text, text text, created_at timestamptz)`
   - `suggestions (id uuid pk, user_id uuid null, name text, url text, category text, why text, status text default 'pending', created_at timestamptz)`
3. Enable Row Level Security on every table; policies: a user reads/writes
   only rows where `auth.uid() = user_id` (suggestions: insert for anyone,
   select/update for the owner only).
4. Use Supabase Auth (email/password) instead of `LocalAuthStore`, implement
   `AuthStore` + a `SupabaseBookmarkStore`, and on first login merge the
   local guest bookmarks (same merge rule as `mergeGuestBookmarks` today).
5. Keep the local adapter as the offline fallback until Supabase is verified.

## Structure

- `src/data/catalog.json` + `catalog.ts` — the only source of site truth.
- `src/lib/catalog.ts` — **server-only** helpers (search, picks, daily hash, use cases).
- `src/lib/store.ts` — client local state (bookmarks, clicks, mood, ludo, suggestions).
- `src/lib/auth.ts` — local auth + `AuthStore` adapter interface.
- `src/i18n/` — UI chrome strings in 12 languages (en, hi, es, fr, de, pt, ar, zh, ja, ru, bn, ta). Site descriptions stay English.
- `src/app/` — `/`, `/category/[id]`, `/website/[slug]`, `/nyra`, `/bookmarks`,
  `/ludo`, `/discover`, `/daily`, `/use-cases`, `/suggest`, `/search`,
  `/about`, `/privacy`, `/terms`, `/profile`, plus `/api/catalog`, `/api/nyra`.

## Notes

- `~/workspace/ts-spaces/find-hub-live` (AJ's Muse copy) was not touched.
- No money was spent. GitHub: https://github.com/CodeWeaverAJ/nexlume.
- Deploy target is Cloudflare Workers (NOT Vercel — Vercel bans adult content,
  and NexLume has 29 adult sites). OpenNext adapter: `@opennextjs/cloudflare`
  1.20.18 + Wrangler 4.166.0. `wrangler.jsonc` uses compatibility_date
  2026-11-26 — the newest date the workerd binary bundled with Wrangler
  4.166.0 supports locally (2026-12-06 is rejected by local preview).
  Dashboard import (under adityajha076@gmail.com, never the chief account):
  Workers → Create → connect GitHub CodeWeaverAJ/nexlume → build with
  OpenNext → deploy. `npm run preview` serves the built Worker locally;
  `npm run deploy` builds + deploys (needs a main-account login/token).
  No R2 incremental-cache bucket is needed — the OpenNext build passes
  without one. No live URL yet; dashboard deploy + real-browser check
  are the next steps.
- `npm install` here uses the ANIMYRA `package-lock.json` verbatim: the npm
  registry currently cannot resolve a transitive `@babel/code-frame@^7.29.17`
  range, so a fresh resolve fails; the pinned lockfile installs cleanly.
