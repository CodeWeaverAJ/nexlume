"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useLang } from "./LangProvider";
import { adjustMood, isAdultUnlocked, lsGet, lsSet, setAdultUnlocked } from "../lib/store";
import { LockIcon, PlayIcon, ExternalIcon, ChatIcon, XIcon, ArrowUpIcon, MusicIcon, NewsIcon, SparkleIcon, CompassIcon } from "./Icons";
import { BackButton } from "./BackButton";
import { AdultUnlockModal } from "./AdultGate";
import { SiteLogo, clampWords } from "./SiteLogo";
import type { SiteLite } from "./SiteCard";

export type MediaItem = { kind: "video" | "news"; title: string; url: string; embedUrl?: string; snippet?: string; source?: string; thumbnailUrl?: string; thumbRatio?: "16:9" | "4:3" };
export type NyraMsg = { role: "user" | "nyra"; text: string; picks?: SiteLite[]; media?: MediaItem[] };

const HISTORY_KEY = "nexlume:nyraHistory";
const FACTS_KEY = "nexlume:nyraFacts";
/** Suggestion cards on a fresh/empty chat (approved 6 Dec NYRA fix).
 *  Claude-style starter cards, not bare chips: each says what it does.
 *  `send` is the text actually sent — the label can be friendlier than
 *  the intent phrase the server matches ("Discover something new" sends
 *  the "Surprise me" intent). */
const SUGGESTIONS: { label: string; sub: string; send: string; icon: React.ReactNode }[] = [
  { label: "Play a song", sub: "Hear a track on YouTube", send: "Play a song", icon: <MusicIcon size={18} /> },
  { label: "Find a free AI tool", sub: "AI tools that cost nothing", send: "Find me a free AI tool", icon: <SparkleIcon size={18} /> },
  { label: "Latest news", sub: "Today's top headlines", send: "Latest news", icon: <NewsIcon size={18} /> },
  { label: "Discover something new", sub: "A random site from the hub", send: "Surprise me", icon: <CompassIcon size={18} /> },
];
export type NyraFacts = { name?: string; favourites?: Record<string, string>; likes?: string[] };

/** Pull small facts out of what the user says ("my name is…", "my
 *  favourite movie is…", "I love…") and remember them on this device, so
 *  NYRA can answer "what's my name?" days later. Mirrors the server's
 *  extraction; the server also scans the sent history. */
function extractFacts(text: string, into: NyraFacts): boolean {
  let changed = false;
  const name = text.match(/\b(?:my name is|call me|i am|i'm)\s+([A-Za-z][A-Za-z'-]{1,20})\b/i);
  if (name && !/^(sad|happy|bored|tired|fine|ok|okay|here|just|so|very|really|not|good|great|bad)$/i.test(name[1])) {
    into.name = name[1].replace(/^[a-z]/, (c) => c.toUpperCase());
    changed = true;
  }
  const fav = text.match(/\bmy favou?rite\s+([a-z]+)\s+is\s+(.+?)(?:\.|$)/i);
  if (fav) {
    into.favourites = { ...(into.favourites ?? {}), [fav[1].toLowerCase()]: fav[2].trim().replace(/\.$/, "") };
    changed = true;
  }
  const like = text.match(/\bi (?:really )?(?:love|like)\s+([a-z][a-z ]{1,30}?)(?:\.|,|!|$)/i);
  if (like && !/^(it|that|this|you|to|it )/.test(like[1].trim())) {
    into.likes = Array.from(new Set([...(into.likes ?? []), like[1].trim()])).slice(-5);
    changed = true;
  }
  return changed;
}

/** YouTube videoId out of a media item (embed URL or watch URL). */
function videoIdOf(item: MediaItem): string | null {
  const fromEmbed = item.embedUrl?.match(/\/embed\/([A-Za-z0-9_-]{11})/)?.[1];
  if (fromEmbed) return fromEmbed;
  try {
    const v = new URL(item.url).searchParams.get("v");
    if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;
  } catch { /* not a watch URL — no thumbnail available */ }
  return null;
}

/** A video card that shows the real YouTube thumbnail first and only loads
 *  the iframe when tapped — the iframe on its own renders a black rectangle
 *  until it starts playing. Title is shown in full (wraps, never truncated).
 *  Capped at 540px wide: the earlier full-bubble width made one card fill
 *  ~470px of viewport height and dominate the conversation.
 *  Thumbnail: the server resolves a working URL (maxresdefault -> mqdefault
 *  -> hqdefault) and sends it as item.thumbnailUrl — the client trusts that
 *  first, because a client-only onError is unreliable: with SSR the <img>
 *  can fail before React hydrates, so the error fires with no listener, and
 *  on some YouTube edges the grey placeholder even arrives with a 200. The
 *  onError chain below is only a second layer, plus a mount check for an
 *  image that already failed before hydration (complete + naturalWidth 0).
 *  hqdefault is 4:3, so it is letterboxed (object-contain on black) inside
 *  the 16:9 frame instead of being stretched or cropped.
 *  Playback: `playing` is owned by the parent (NyraChat), one key for the
 *  whole chat — starting a card unmounts any other card's iframe, so two
 *  videos can never play at once. */
function VideoCard({ item, playing, onPlay, onThumbLoad }: { item: MediaItem; playing: boolean; onPlay: () => void; onThumbLoad?: () => void }) {
  const videoId = videoIdOf(item);
  // Candidate thumbnails, best first: the server-resolved one, then the
  // full chain (deduped). The index advances on error / failed mount.
  const candidates = useRef<{ url: string; ratio: "16:9" | "4:3" }[]>([]);
  if (candidates.current.length === 0 && videoId) {
    const chain: { url: string; ratio: "16:9" | "4:3" }[] = [
      { url: `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`, ratio: "16:9" },
      { url: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`, ratio: "16:9" },
      { url: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`, ratio: "4:3" },
    ];
    candidates.current = item.thumbnailUrl
      ? [{ url: item.thumbnailUrl, ratio: item.thumbRatio ?? "16:9" }, ...chain.filter((c) => c.url !== item.thumbnailUrl)]
      : chain;
  }
  const [thumbIdx, setThumbIdx] = useState(0);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const thumb = candidates.current[thumbIdx];
  // If the image already failed before hydration, onError never fires —
  // catch that here and step to the next candidate.
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0 && thumbIdx < candidates.current.length - 1) {
      setThumbIdx((i) => i + 1);
    }
  }, [thumbIdx]);
  return (
    <div className="mx-auto w-full max-w-[460px] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
      {item.kind === "video" && item.embedUrl && videoId && !playing ? (
        <button
          type="button"
          onClick={onPlay}
          className="relative block aspect-video w-full"
          aria-label={`Play ${item.title}`}
        >
          <img ref={imgRef} src={thumb?.url ?? ""} alt="" loading="lazy" onLoad={onThumbLoad} onError={() => { if (thumbIdx < candidates.current.length - 1) setThumbIdx((i) => i + 1); }} className={`h-full w-full bg-black ${thumb?.ratio === "4:3" ? "object-contain" : "object-cover"}`} />
          {/* Play button sits bottom-left, not centred: the centred
            * circle covered the title art in the middle of thumbnails
            * (it sat right on the "D" of "FADED"). Smaller, too. */}
          <span className="absolute bottom-3 left-3 flex items-center justify-center" aria-hidden="true">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white">
              <PlayIcon size={20} />
            </span>
          </span>
        </button>
      ) : item.kind === "video" && item.embedUrl ? (
        <div className="aspect-video w-full">
          <iframe src={`${item.embedUrl}?autoplay=1`} title={item.title} className="h-full w-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
        </div>
      ) : null}
      <div className="p-2.5">
        <p className="break-words text-sm font-semibold text-[var(--text)]">{item.title}</p>
        {item.snippet && <p className="mt-0.5 break-words text-xs text-[var(--muted)]">{item.snippet}</p>}
        <a href={item.url} target="_blank" rel="noopener noreferrer" className="mt-1.5 inline-flex items-center gap-1 text-[13px] font-bold text-[var(--lavender)] hover:underline">
          {item.kind === "video" ? <><PlayIcon size={13} /> Watch on YouTube</> : <>{item.source ?? "Read more"} <ExternalIcon size={12} /></>}
        </a>
      </div>
    </div>
  );
}

/** Shared visual-viewport tracking (artifact behaviour, Brave-proof).
 *  `interactive-widget=resizes-content` (layout viewport) makes the
 *  LAYOUT viewport shrink with the keyboard, so innerHeight and the
 *  visual viewport shrink together and `innerHeight - vv.height` stays
 *  ~0 even with the keyboard open. The keyboard is therefore detected
 *  against the tallest viewport seen (the keyboard-closed height),
 *  not the current innerHeight — the same comparison still works in
 *  browsers that overlay the keyboard instead (innerHeight stays
 *  full there, vv.height shrinks). `kb` is the overlay lift: the
 *  keyboard height when it overlays, 0 when the layout resized. */
function useKeyboard() {
  const [state, setState] = useState({ vvHeight: null as number | null, keyboardOpen: false, kb: 0 });
  const fullRef = useRef(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => {
      const vh = Math.round(vv.height);
      const ih = Math.round(window.innerHeight);
      // Only grow the "full" height while the keyboard is closed
      // (viewports equal) — otherwise the shrunk height would become
      // the new full and the keyboard would never be detected.
      if (ih - vh <= 120) fullRef.current = Math.max(fullRef.current, ih, vh);
      setState({ vvHeight: vh, keyboardOpen: fullRef.current - vh > 120, kb: Math.max(0, ih - vh) });
    };
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  return state;
}

export function NyraChat({ compact = false, full = false, onClose }: { compact?: boolean; full?: boolean; onClose?: () => void }) {
  const { t } = useLang();
  // Canonical empty state: no seeded greeting message — when there are no
  // messages the chat shows the Claude-style greeting + starter cards.
  const [messages, setMessages] = useState<NyraMsg[]>(() => {
    if (typeof window === "undefined") return [];
    return lsGet<NyraMsg[]>(HISTORY_KEY, []);
  });
  // The name Freya already knows (remembered on this device) — the
  // greeting uses it, Claude-style ("How can I help you today, AJ?").
  const [factName] = useState(() => (typeof window === "undefined" ? undefined : lsGet<NyraFacts>(FACTS_KEY, {}).name));
  // Placeholder clears while focused: the caret sat on top of the
  // placeholder's first letter ("M" of "Message Freya…") and read as a
  // rendering glitch. The hint is only needed before typing anyway.
  const [inputFocused, setInputFocused] = useState(false);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [locked, setLocked] = useState(() => (typeof window === "undefined" ? true : !isAdultUnlocked()));
  const [showUnlock, setShowUnlock] = useState(false);
  // The one video currently playing, as "messageIndex:itemIndex" — starting
  // a card unmounts any other card's iframe, so two videos can never play
  // at once (both soundtracks overlapping was a real bug: Faded kept
  // playing while Bohemian Rhapsody started).
  const [playingKey, setPlayingKey] = useState<string | null>(null);

  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { lsSet(HISTORY_KEY, messages.slice(-40)); }, [messages]);
  // First scroll is instant, later ones smooth: the restored chat used
  // to animate in on load, so a screenshot (or the user) caught the
  // first card half cut off mid-animation with its thumbnail missing.
  const firstScroll = useRef(true);
  useEffect(() => {
    const behavior = firstScroll.current ? "auto" : "smooth";
    firstScroll.current = false;
    endRef.current?.scrollIntoView({ behavior, block: "end" });
  }, [messages, typing]);

  // ── Phone keyboard tracking (artifact App.tsx, via useKeyboard) ──
  // While the keyboard is open the chat is sized to the visible area,
  // so the newest messages and the composer sit just above the keys
  // instead of hiding behind them — the exact bug in AJ's phone
  // screenshots. With resizes-content the layout viewport already
  // shrinks, so 100dvh tracks the keys on its own; the vvHeight style
  // below is the fallback for browsers that overlay the keyboard.
  const { vvHeight, keyboardOpen } = useKeyboard();
  // Re-pin to the newest message as the keyboard settles, so the latest
  // reply is never left hidden behind it (artifact NyraChatBox).
  useEffect(() => {
    if (!keyboardOpen) return;
    scrollToEnd();
    const t = window.setTimeout(scrollToEnd, 200);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyboardOpen]);

  async function send(text: string) {
    const msg = text.trim();
    if (!msg || typing) return;
    setInput("");
    const mood = adjustMood(msg);
    // Remember anything the user just told her about themselves.
    const facts = lsGet<NyraFacts>(FACTS_KEY, {});
    if (extractFacts(msg, facts)) lsSet(FACTS_KEY, facts);
    const history = [...messages, { role: "user" as const, text: msg }];
    setMessages(history);
    setTyping(true);
    try {
      const res = await fetch("/api/nyra", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: msg,
          history: history.slice(-10).map((m) => ({ role: m.role, text: m.text })),
          adultUnlocked: isAdultUnlocked(),
          mood: mood.mood, trust: mood.trust,
          facts,
        }),
      });
      const data = await res.json();
      setMessages((prev) => [...prev, { role: "nyra", text: data.reply ?? "Hmm, I lost that thought. Try asking again?", picks: data.picks ?? [], media: data.media ?? [] }]);
    } catch {
      setMessages((prev) => [...prev, { role: "nyra", text: "My connection dropped for a second — but I'm still here. Try asking again?" }]);
    } finally {
      setTyping(false);
    }
  }

  const inputRef = useRef<HTMLTextAreaElement>(null);

  function growInput() {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }

  // When the keyboard opens on a phone, scroll the latest reply into view
  // — otherwise the new answer sits hidden behind the keyboard.
  function scrollToEnd() {
    setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }), 120);
  }

  // Thumbnails load late and grow their cards after the scroll has
  // already pinned to the end — the view then sits mid-card with the
  // first card half cut off at the top. Re-pin, but only if the user
  // is already near the bottom (never yank someone who scrolled up
  // to read).
  const scrollRef = useRef<HTMLDivElement>(null);
  function pinIfNearEnd() {
    const el = scrollRef.current;
    if (!el) return;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 160) scrollToEnd();
  }

  // Root height — full-screen chat (ChatGPT-style): the page IS the
  // chat. There is no site header on /freya any more (Header returns
  // null there), so the chat is exactly 100dvh — no card, no page
  // padding, no bottom tab bar, no page scroll. While the keyboard is
  // open the height is the visible area instead (vvHeight, nothing
  // above the chat to subtract), so the composer sits flush just
  // above the keys with no dead gap underneath and the message column
  // shrinks to fit. The compact mini-chat window is 80dvh. The old
  // card height is kept only as a fallback.
  const fullHeight = "h-[100dvh]";
  return (
    <div
      className={`flex flex-col ${compact ? "h-[80dvh]" : full ? fullHeight : "h-[calc(100dvh-180px-env(safe-area-inset-bottom))] min-h-[420px] lg:h-[calc(100dvh-128px)]"}`}
      style={!compact && keyboardOpen && vvHeight !== null ? { height: Math.max(240, vvHeight - (full ? 0 : 84)), minHeight: 0 } : undefined}
    >
      {/* Chat header: ONE row, stable layout. Back in a bordered
        * circle (the bare grey "←" was easy to miss), a smaller 32px
        * orb, just "Freya" — no subtitle row any more (AJ: remove
        * "Your intelligent companion." everywhere here). "New chat"
        * is ALWAYS rendered on the full page: when there are no
        * messages it is invisible but keeps its space, so the lock
        * pill never jumps position between states. The lock pill is
        * a calm muted pill now — the red outline read as an error.
        * Unlocking is NOT a single tap: it opens the
        * age-confirmation step (date of birth + explicit 18+
        * confirmation). */}
      <div className={`border-b border-[var(--border)] px-3 py-2 sm:px-4 ${full ? "" : "py-3"}`}>
        <div className={`flex items-center ${compact ? "gap-2" : "gap-2.5"}`}>
          {!compact ? (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border)] text-[var(--text)]">
              <BackButton iconOnly />
            </span>
          ) : (
            <span className="shrink-0 text-[var(--lavender)]"><ChatIcon size={22} /></span>
          )}
          <div className="nyra-orb nyra-orb-sm" style={{ width: 32, height: 32 }} aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className={`font-display truncate font-black text-[var(--lavender)] ${compact ? "text-lg" : "text-lg"}`}>Freya</p>
          </div>
          {!compact ? (
            <button
              type="button"
              onClick={() => { if (messages.length > 0) { setMessages([]); setPlayingKey(null); } }}
              disabled={messages.length === 0}
              className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-[var(--border)] px-2.5 py-1 text-[11px] font-semibold text-[var(--muted)] hover:text-[var(--text)] ${messages.length === 0 ? "invisible" : ""}`}
              title="Start a new chat"
            >
              New chat
            </button>
          ) : messages.length > 0 && (
            <button
              type="button"
              onClick={() => { setMessages([]); setPlayingKey(null); }}
              className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-[var(--border)] px-2 py-1 text-[11px] font-semibold text-[var(--muted)] hover:text-[var(--text)]"
              title="Clear this chat"
            >
              Clear chat
            </button>
          )}
          <button
            type="button"
            onClick={() => { if (locked) { setShowUnlock(true); } else { setAdultUnlocked(false); setLocked(true); } }}
            className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-1 text-[11px] font-semibold ${locked ? "border-[var(--border)] text-[var(--muted)]" : "border-[var(--accent)] text-[var(--accent)]"}`}
            title={locked ? "Adults Only is locked for this visit" : "Adults Only unlocked for this visit — tap to lock again"}
          >
            <LockIcon size={12} /> {compact ? null : locked ? "18+ locked" : "18+ unlocked"}
          </button>
          {compact && onClose && (
            <button type="button" onClick={onClose} aria-label="Close chat" className="shrink-0 rounded-full p-1 text-[var(--muted)] hover:text-[var(--text)]">
              <XIcon size={18} />
            </button>
          )}
          {showUnlock && <AdultUnlockModal onUnlocked={() => { setShowUnlock(false); setLocked(false); }} onClose={() => setShowUnlock(false)} />}
        </div>
      </div>

      {/* Message column, max-w-3xl, own scroll box scrolling to the end.
        *  The empty state is the Claude-style greeting + starter cards.
        *  It is vertically centred (my-auto in a min-h-full flex
        *  column), not top-aligned — top-aligned left a big empty dark
        *  gap below it on phones. */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto overscroll-contain px-3 py-5 sm:px-4">
        <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col space-y-6">
          {messages.length === 0 && !typing ? (
            <div className="my-auto flex flex-col items-center py-6 text-center">
              <div className="nyra-orb ring-1 ring-white/15" style={{ width: 60, height: 60 }} aria-hidden="true" />
              <p className="font-display mt-5 text-[26px] font-black leading-tight text-[var(--text)] sm:text-3xl">
                How can I help you today{factName ? `, ${factName}` : ""}?
              </p>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-[var(--muted)]">
                Ask me to find websites, play songs, or catch you up on the news.
              </p>
              {/* Starter cards, Claude-style: a clean 2×2 grid, each
                * card saying what it does — no orphaned chip alone on
                * a second row, no wrapping mess. Fresh/empty chat
                * only — they disappear once the conversation starts. */}
              <div className="mt-7 grid w-full max-w-md grid-cols-2 gap-2.5 text-left">
                {SUGGESTIONS.map((s) => (
                  <button key={s.label} type="button" onClick={() => send(s.send)} disabled={typing}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 text-left hover:border-[var(--accent)] disabled:opacity-40">
                    <span className="text-[var(--lavender)]">{s.icon}</span>
                    <span className="mt-2 block text-sm font-semibold leading-snug text-[var(--text)]">{s.label}</span>
                    <span className="mt-0.5 block text-xs leading-snug text-[var(--muted)]">{s.sub}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m, i) => (
              m.role === "user" ? (
                <div key={i} className="flex justify-end">
                  <div className="bubble-user w-fit max-w-[85%] sm:max-w-[75%]">
                    <p className="whitespace-pre-wrap break-words text-[15.5px] leading-[1.65]">{m.text}</p>
                  </div>
                </div>
              ) : (
                <div key={i} className="flex items-start gap-2">
                  <div className="nyra-orb nyra-orb-xs mt-3 shrink-0" aria-hidden="true" />
                  {/* Media messages get the full bubble width: a
                    * shrink-wrapped bubble sized itself to the short reply
                    * text, squeezing video cards into a ~300px column. */}
                  <div className={`bubble-nyra min-w-0 flex-1 ${m.media && m.media.length > 0 ? "w-full max-w-[640px]" : "max-w-[640px]"}`}>
                    <p className="whitespace-pre-wrap break-words text-[15.5px] leading-[1.65]">{m.text}</p>
                    {m.picks && m.picks.length > 0 && (
                      <div className="mt-3 space-y-2">
                        {m.picks.map((s) => (
                          <div key={s.slug} className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2">
                            <SiteLogo name={s.name} home={s.home} size="sm" />
                            <span className="min-w-0 flex-1">
                              <Link href={`/website/${s.slug}`} className="block truncate text-sm font-semibold text-[var(--text)] hover:text-[var(--accent)]">{s.name}</Link>
                              <span className="block break-words text-xs text-[var(--muted)]">{clampWords(s.desc, 90)}</span>
                            </span>
                            <a href={s.home} target="_blank" rel="noopener noreferrer" className="shrink-0 rounded-full bg-[var(--accent)] p-1.5 text-white" aria-label={`Visit ${s.name}`}>
                              <ExternalIcon size={13} />
                            </a>
                          </div>
                        ))}
                      </div>
                    )}
                    {m.media && m.media.length > 0 && (
                      <div className="mt-3 space-y-3">
                        {m.media.map((item, j) => {
                          const key = `${i}:${j}`;
                          return <VideoCard key={j} item={item} playing={playingKey === key} onPlay={() => setPlayingKey(key)} onThumbLoad={pinIfNearEnd} />;
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )
            ))
          )}
          {typing && (
            <div className="flex items-start gap-2">
              <div className="nyra-orb nyra-orb-xs mt-3 shrink-0" aria-hidden="true" />
              <div className="bubble-nyra typing-dots" aria-label="Freya is typing"><span /><span /><span /></div>
            </div>
          )}
          <div ref={endRef} />
        </div>
      </div>

      {/* Composer: slim pill, auto-growing textarea (max 132px), 40px
        *  round send button with a WHITE up arrow. Idle (empty) it is
        *  a muted surface button; with text it turns lavender — the
        *  old black arrow on purple read as permanently disabled.
        *  Enter sends, Shift+Enter is a newline. Focus is a slim
        *  lavender border + soft halo hugging the pill — never a thick
        *  offset rectangle. Safe-area padding below, so the pill never
        *  sits flush on the very bottom edge. No disclaimer under the
        *  composer — AJ asked for it gone. */}
      <div className="border-t border-[var(--border)] px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2.5">
        <form className="mx-auto flex w-full max-w-3xl items-end gap-2 rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-[0_1px_2px_rgb(4_2_12/0.5),0_10px_28px_-14px_rgb(4_2_12/0.75)] focus-within:border-[var(--lavender)]/70 focus-within:shadow-[0_0_0_3px_rgb(192_132_252/0.15)]"
          onSubmit={(e) => { e.preventDefault(); send(input); }}>
          <textarea
            ref={inputRef}
            rows={1}
            value={input}
            onChange={(e) => { setInput(e.target.value); growInput(); }}
            onFocus={() => { setInputFocused(true); scrollToEnd(); }}
            onBlur={() => setInputFocused(false)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
            placeholder={inputFocused ? "" : t("typeMessage")}
            aria-label={t("typeMessage")}
            className="max-h-[132px] min-w-0 flex-1 resize-none bg-transparent px-3 py-1.5 text-[15.5px] text-[var(--text)] outline-none placeholder:text-[var(--muted)]"
          />
          <button type="submit" disabled={!input.trim() || typing} aria-label={t("send")}
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors disabled:opacity-40 ${input.trim() ? "bg-[var(--lavender)] text-white shadow-[0_8px_20px_-8px_rgb(192_132_252/0.8)]" : "bg-[var(--surface2)] text-[var(--muted)]"}`}>
            <ArrowUpIcon size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}

/** Floating Freya button — a 46px (52px desktop) lavender circle with
 *  ONLY a clean chat-bubble glyph, no text, no orb, at right-4 /
 *  bottom calc(96px + safe-area) on phones (above the 5-tab bottom nav)
 *  and bottom-5 on desktop. Small on purpose: at 54px it competed
 *  with the bottom nav and covered content. The old abstract Y mark
 *  read as the letter "Y" and looked wrong, so it is gone. Open state
 *  shows a black X. Hidden on the Freya page itself and while the
 *  phone menu is open. The window sits above it: bottom calc(164px +
 *  safe-area), w min(94vw, 420px), max-h 85dvh — bigger than the old
 *  370px / 70vh card, which felt cramped — rounded-2xl, lavender/60
 *  border. Keyboard fix: when the on-screen keyboard opens, the mini
 *  window is lifted by that gap (--kb), otherwise the composer and
 *  the newest reply hide behind the keyboard (the exact bug in AJ's
 *  phone screenshot, where the orb overlapped a Visit button and the
 *  reply was never visible). The launcher itself HIDES while the
 *  keyboard is open (unless the window is open): lifted by --kb it
 *  used to land mid-screen, right on top of the hero headline, while
 *  typing in the search box. */
export function FloatingNyra() {
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  // Hide the launcher while scrolling down, show it on scroll up:
  // a fixed button can never cover an interactive element (e.g. a
  // bookmark star) while the page is at rest after scrolling down.
  const [scrollHidden, setScrollHidden] = useState(false);
  const pathname = usePathname();
  // Keyboard tracking (shared hook): `kb` lifts the launcher/window
  // by the keyboard height when it overlays; `keyboardOpen` hides the
  // fixed chrome via the kb-open class. The launcher itself is HIDDEN
  // while the keyboard is open (unless the mini window is open, when
  // it is the ✕ that closes it) — lifted by --kb it used to land
  // mid-screen, right on top of the hero headline, while typing in
  // the search box.
  const { kb, keyboardOpen } = useKeyboard();
  useEffect(() => {
    let last = window.scrollY;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = window.scrollY;
        setScrollHidden(y > 140 && y > last + 4);
        last = y;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); cancelAnimationFrame(raf); };
  }, []);
  useEffect(() => {
    const onMenu = (e: Event) => setMenuOpen((e as CustomEvent<{ open: boolean }>).detail?.open ?? false);
    window.addEventListener("nexlume:menu", onMenu);
    return () => window.removeEventListener("nexlume:menu", onMenu);
  }, []);
  useEffect(() => {
    // Phone keyboard open: hide the fixed chrome — bottom tab bar,
    // back-to-top — via the kb-open class, otherwise it floats over
    // the keyboard and hides the newest messages.
    document.documentElement.classList.toggle("kb-open", keyboardOpen);
    return () => { document.documentElement.classList.remove("kb-open"); };
  }, [keyboardOpen]);
  if (pathname === "/freya" || pathname === "/nyra" || menuOpen) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-label={open ? "Close Freya chat" : "Chat with Freya"}
        className={`fixed right-4 z-50 flex h-[46px] w-[46px] items-center justify-center rounded-full bg-[var(--lavender)] text-black shadow-[0_12px_30px_-8px_rgb(192_132_252/0.8)] transition-all duration-200 bottom-[calc(96px+env(safe-area-inset-bottom)+var(--kb,0px))] sm:right-6 lg:bottom-[calc(20px+var(--kb,0px))] lg:h-[52px] lg:w-[52px] ${((scrollHidden || keyboardOpen) && !open) ? "pointer-events-none translate-y-[130px] opacity-0" : ""}`}
        style={{ ["--kb" as string]: `${kb}px` }}>
        {open ? <span className="text-xl font-black">✕</span> : <ChatIcon size={24} />}
      </button>
      {open && (
        <div className="fixed right-4 z-50 w-[min(94vw,420px)] overflow-hidden rounded-2xl border border-[var(--lavender)]/60 bg-[var(--surface)] bottom-[calc(164px+env(safe-area-inset-bottom)+var(--kb,0px))] max-h-[85dvh] sm:right-6 lg:bottom-[calc(92px+var(--kb,0px))]"
          style={{ ["--kb" as string]: `${kb}px` }}>
          <NyraChat compact onClose={() => setOpen(false)} />
        </div>
      )}
    </>
  );
}
