"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useLang } from "./LangProvider";
import { adjustMood, isAdultUnlocked, lsGet, lsSet, setAdultUnlocked } from "../lib/store";
import { LockIcon, PlayIcon, ExternalIcon, ChatIcon, ArrowUpIcon, MusicIcon, NewsIcon, SparkleIcon, CompassIcon } from "./Icons";
import { BackButton } from "./BackButton";
import { AdultUnlockModal } from "./AdultGate";
import { Aurora } from "./Aurora";
import { Starfield } from "./Starfield";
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
  { label: "Play a song", sub: "Hear a track, any source", send: "Play a song", icon: <MusicIcon size={18} /> },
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
  // "I am sorry" is an apology, never a name — "sorry" must never be
  // stored as the user's name (it used to reply "Nice to meet you, Sorry!").
  if (name && !/^(sad|happy|bored|tired|fine|ok|okay|here|just|so|very|really|not|good|great|bad|sorry)$/i.test(name[1])) {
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
  // Direct video files (any source) play natively, not in an iframe.
  const isDirect = !!item.embedUrl && /\.(mp4|webm|mov|m4v)(\?[^ ]*)?$/i.test(item.embedUrl);
  // Candidate thumbnails, best first: the server-resolved one, then the
  // full chain (deduped). The index advances on error / failed mount.
  // Non-YouTube items (Vimeo/Dailymotion) use only the server thumbnail.
  const candidates = useRef<{ url: string; ratio: "16:9" | "4:3" }[]>([]);
  if (candidates.current.length === 0) {
    if (videoId) {
      const chain: { url: string; ratio: "16:9" | "4:3" }[] = [
        { url: `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`, ratio: "16:9" },
        { url: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`, ratio: "16:9" },
        { url: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`, ratio: "4:3" },
      ];
      candidates.current = item.thumbnailUrl
        ? [{ url: item.thumbnailUrl, ratio: item.thumbRatio ?? "16:9" }, ...chain.filter((c) => c.url !== item.thumbnailUrl)]
        : chain;
    } else if (item.thumbnailUrl) {
      candidates.current = [{ url: item.thumbnailUrl, ratio: item.thumbRatio ?? "16:9" }];
    }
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
      {item.kind === "video" && item.embedUrl && !playing ? (
        <button
          type="button"
          onClick={onPlay}
          className="relative block aspect-video w-full"
          aria-label={`Play ${item.title}`}
        >
          {thumb ? (
            <img ref={imgRef} src={thumb.url} alt="" loading="lazy" onLoad={onThumbLoad} onError={() => { if (thumbIdx < candidates.current.length - 1) setThumbIdx((i) => i + 1); }} className={`h-full w-full bg-black ${thumb.ratio === "4:3" ? "object-contain" : "object-cover"}`} />
          ) : (
            <span className="flex h-full w-full items-center justify-center bg-black text-white/70"><PlayIcon size={36} /></span>
          )}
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
        isDirect ? (
          <div className="aspect-video w-full bg-black">
            <video src={item.embedUrl} controls autoPlay className="h-full w-full" />
          </div>
        ) : (
          <div className="aspect-video w-full">
            <iframe src={`${item.embedUrl}?autoplay=1`} title={item.title} className="h-full w-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
          </div>
        )
      ) : null}
      <div className="p-2.5">
        <p className="break-words text-sm font-semibold text-[var(--text)]">{item.title}</p>
        {item.snippet && <p className="mt-0.5 break-words text-xs text-[var(--muted)]">{item.snippet}</p>}
        <a href={item.url} target="_blank" rel="noopener noreferrer" className="mt-1.5 inline-flex items-center gap-1 text-[13px] font-bold text-[var(--lavender)] hover:underline">
          {item.kind === "video"
            ? <><PlayIcon size={13} /> {item.source === "Direct link" ? "Open video file" : `Watch on ${item.source ?? "YouTube"}`}</>
            : <>{item.source ?? "Read more"} <ExternalIcon size={12} /></>}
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

export function NyraChat() {
  const { t } = useLang();
  // Canonical empty state: no seeded greeting message — when there are no
  // messages the chat shows the Claude-style greeting + starter cards.
  // Starts empty — the same as the server renders — and the saved chat,
  // remembered name and adult-lock state load in an effect after mount.
  // Reading them during the first render made the server (empty chat,
  // "18+ locked") and the client (restored history, "18+ unlocked")
  // disagree, which React logs as hydration error #418 for every
  // returning visitor. `hydrated` guards the persist effect so the
  // first mount never overwrites the saved history with the empty
  // initial state.
  const [messages, setMessages] = useState<NyraMsg[]>([]);
  const [hydrated, setHydrated] = useState(false);
  // The name Freya already knows (remembered on this device) — the
  // greeting uses it, Claude-style ("How can I help you today, AJ?").
  const [factName, setFactName] = useState<string | undefined>(undefined);
  // Placeholder clears while focused: the caret sat on top of the
  // placeholder's first letter ("M" of "Message Freya…") and read as a
  // rendering glitch. The hint is only needed before typing anyway.
  const [inputFocused, setInputFocused] = useState(false);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  // Alive-chatting phase: "thinking" (three dots + "Thinking…", orb
  // breathing) then "streaming" (reply reveals word by word, like
  // ChatGPT/Claude) — never an instant full paste, which read as a
  // pasted script. `typing` is the busy flag (input/send disabled);
  // `phase` drives what the user sees. `streamingIdx` is the message
  // currently being revealed. `streamActive` lets New chat / unmount
  // stop a stream mid-flight instead of writing into a cleared chat.
  const [phase, setPhase] = useState<"idle" | "thinking" | "streaming">("idle");
  const [streamingIdx, setStreamingIdx] = useState<number | null>(null);
  const streamTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const streamTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const streamActive = useRef(false);
  // Sparkle beat when a reply finishes: the orbs flash bright once
  // (1.2s), so finishing feels like a small event, not a silent
  // stop. Cleared on unmount / New chat so it never lingers.
  const [sparkle, setSparkle] = useState(false);
  const sparkleTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  function triggerSparkle() {
    setSparkle(true);
    if (sparkleTimeout.current) clearTimeout(sparkleTimeout.current);
    sparkleTimeout.current = setTimeout(() => setSparkle(false), 1200);
  }
  useEffect(() => () => { if (streamTimer.current) clearInterval(streamTimer.current); if (streamTimeout.current) clearTimeout(streamTimeout.current); if (sparkleTimeout.current) clearTimeout(sparkleTimeout.current); }, []);
  const [locked, setLocked] = useState(true);
  const [showUnlock, setShowUnlock] = useState(false);
  // The one video currently playing, as "messageIndex:itemIndex" — starting
  // a card unmounts any other card's iframe, so two videos can never play
  // at once (both soundtracks overlapping was a real bug: Faded kept
  // playing while Bohemian Rhapsody started).
  const [playingKey, setPlayingKey] = useState<string | null>(null);

  const endRef = useRef<HTMLDivElement>(null);
  // First scroll is instant, later ones smooth (see the scroll effect).
  const firstScroll = useRef(true);
  // Load the saved chat state after mount (see the note on `messages`).
  useEffect(() => {
    setMessages(lsGet<NyraMsg[]>(HISTORY_KEY, []));
    setFactName(lsGet<NyraFacts>(FACTS_KEY, {}).name);
    setLocked(!isAdultUnlocked());
    setHydrated(true);
    // The restored chat must land instantly, not smooth-scroll in:
    // the scroll effect below runs once on the empty mount and would
    // otherwise spend the one instant scroll before the history lands.
    firstScroll.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (hydrated) lsSet(HISTORY_KEY, messages.slice(-40)); }, [messages, hydrated]);
  // First scroll is instant, later ones smooth: the restored chat used
  // to animate in on load, so a screenshot (or the user) caught the
  // first card half cut off mid-animation with its thumbnail missing.
  // While a reply is streaming the scroll is instant too — a smooth
  // scroll per revealed word would queue up and lag behind the text.
  // Nothing to pin while the chat is still empty (before hydration).
  useEffect(() => {
    if (messages.length === 0 && !typing) return;
    const behavior = firstScroll.current || phase === "streaming" ? "auto" : "smooth";
    firstScroll.current = false;
    endRef.current?.scrollIntoView({ behavior, block: "end" });
  }, [messages, typing, phase]);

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
    // A name of "Sorry" stored by the old bug is not a name — drop it.
    if (facts.name && /^sorry$/i.test(facts.name)) { delete facts.name; lsSet(FACTS_KEY, facts); }
    if (extractFacts(msg, facts)) lsSet(FACTS_KEY, facts);
    const history = [...messages, { role: "user" as const, text: msg }];
    setMessages(history);
    setTyping(true);
    setPhase("thinking");
    const started = Date.now();
    let reply = "Hmm, I lost that thought. Try asking again?";
    let picks: SiteLite[] = [];
    let media: MediaItem[] = [];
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
      reply = data.reply ?? reply;
      picks = data.picks ?? [];
      media = data.media ?? [];
    } catch {
      reply = "My connection dropped for a second — but I'm still here. Try asking again?";
    }
    // Thinking beat: she never answers instantly — at least ~700ms of
    // "Thinking…" even when the server is fast, so the reply feels
    // written, not pasted. Then the text streams in word by word.
    // (If the fetch itself was slow, the beat is already spent and
    // the stream starts at once — never fake long delays.)
    const wait = Math.max(0, 700 - (Date.now() - started));
    streamTimeout.current = setTimeout(() => deliver(reply, picks, media, history.length), wait);
  }

  /** Reveal a reply the way a real assistant does: append an empty
   *  message, then stream the text in word by word; the picks and
   *  media cards only appear once the text has finished, so nothing
   *  pops in all at once. Under prefers-reduced-motion the whole
   *  reply appears at once — motion is the point here, and a user
   *  who asked for less of it gets none of it. */
  function deliver(reply: string, picks: SiteLite[], media: MediaItem[], idx: number) {
    const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const words = reply.split(/\s+/).filter(Boolean);
    setMessages((prev) => [...prev, { role: "nyra", text: reduced ? reply : "", picks: reduced ? picks : [], media: reduced ? media : [] }]);
    if (reduced || words.length <= 1) {
      setStreamingIdx(null);
      setPhase("idle");
      setTyping(false);
      triggerSparkle();
      return;
    }
    streamActive.current = true;
    setStreamingIdx(idx);
    setPhase("streaming");
    // Two words a tick for long replies, so even a long answer
    // finishes in ~2s — snappy, never a slow crawl.
    const step = words.length > 60 ? 2 : 1;
    let shown = 0;
    streamTimer.current = setInterval(() => {
      if (!streamActive.current) {
        if (streamTimer.current) clearInterval(streamTimer.current);
        streamTimer.current = null;
        return;
      }
      shown = Math.min(words.length, shown + step);
      const text = words.slice(0, shown).join(" ");
      setMessages((prev) => {
        const next = [...prev];
        if (next[idx] && next[idx].role === "nyra") next[idx] = { ...next[idx], text };
        return next;
      });
      if (shown >= words.length) {
        if (streamTimer.current) clearInterval(streamTimer.current);
        streamTimer.current = null;
        streamActive.current = false;
        setMessages((prev) => {
          const next = [...prev];
          if (next[idx] && next[idx].role === "nyra") next[idx] = { ...next[idx], picks, media };
          return next;
        });
        setStreamingIdx(null);
        setPhase("idle");
        setTyping(false);
        triggerSparkle();
      }
    }, 35);
  }

  /** New chat: clear the conversation and stop any stream mid-flight,
   *  so its interval never writes into the cleared chat. */
  function clearChat() {
    streamActive.current = false;
    if (streamTimer.current) clearInterval(streamTimer.current);
    if (streamTimeout.current) clearTimeout(streamTimeout.current);
    if (sparkleTimeout.current) clearTimeout(sparkleTimeout.current);
    streamTimer.current = null;
    streamTimeout.current = null;
    sparkleTimeout.current = null;
    setSparkle(false);
    setMessages([]);
    setPlayingKey(null);
    setStreamingIdx(null);
    setPhase("idle");
    setTyping(false);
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

  // Index of the most recent Freya reply — its avatar flashes with
  // the header orb when a reply finishes (see triggerSparkle).
  let lastNyraIdx = -1;
  for (let k = messages.length - 1; k >= 0; k--) {
    if (messages[k].role === "nyra") { lastNyraIdx = k; break; }
  }

  // Root height — full-screen chat (ChatGPT-style): the page IS the
  // chat. There is no site header on /freya any more (Header returns
  // null there), so the chat is exactly 100dvh — no card, no page
  // padding, no bottom tab bar, no page scroll. While the keyboard is
  // open the height is the visible area instead (vvHeight, nothing
  // above the chat to subtract), so the composer sits flush just
  // above the keys with no dead gap underneath and the message column
  // shrinks to fit. `freya-live` while a reply is being prepared or
  // streamed in: the orbs breathe (see globals.css), so she feels
  // alive instead of a static ball.
  return (
    <div
      className={`flex flex-col h-[100dvh] ${phase !== "idle" ? "freya-live" : ""}`}
      style={keyboardOpen && vvHeight !== null ? { height: Math.max(240, vvHeight), minHeight: 0 } : undefined}
    >
      {/* Chat header: ONE row, stable layout. Back in a bordered
        * circle (the bare grey "←" was easy to miss), a smaller 32px
        * orb, just "Freya" — no subtitle row any more (AJ: remove
        * "Your intelligent companion." everywhere here). "New chat"
        * is ALWAYS rendered and visible: tapping it with no messages
        * is a harmless no-op, and because it always occupies its
        * space the lock pill never jumps position between states.
        * The lock pill is a calm muted pill now — the red outline
        * read as an error. Unlocking is NOT a single tap: it opens
        * the age-confirmation step (date of birth + explicit 18+
        * confirmation). */}
      {/* Frosted glass header (futuristic layer). */}
      <div className="glass border-b border-[var(--border)] px-3 py-2 sm:px-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border)] text-[var(--text)]">
            <BackButton iconOnly />
          </span>
          <div className={`nyra-orb nyra-orb-sm ${sparkle ? "orb-sparkle" : ""}`} style={{ width: 32, height: 32 }} aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="font-display truncate font-black text-[var(--lavender)] text-lg">Freya</p>
          </div>
          <button
            type="button"
            onClick={() => { if (messages.length > 0) clearChat(); }}
            className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-[var(--border)] px-2.5 py-1 text-[11px] font-semibold text-[var(--muted)] hover:text-[var(--text)]"
            title="Start a new chat"
          >
            New chat
          </button>
          <button
            type="button"
            onClick={() => { if (locked) { setShowUnlock(true); } else { setAdultUnlocked(false); setLocked(true); } }}
            className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-1 text-[11px] font-semibold ${locked ? "border-[var(--border)] text-[var(--muted)]" : "border-[var(--accent)] text-[var(--accent)]"}`}
            title={locked ? "Adults Only is locked for this visit" : "Adults Only unlocked for this visit — tap to lock again"}
          >
            <LockIcon size={12} /> {locked ? "18+ locked" : "18+ unlocked"}
          </button>
          {showUnlock && <AdultUnlockModal onUnlocked={() => { setShowUnlock(false); setLocked(false); }} onClose={() => setShowUnlock(false)} />}
        </div>
      </div>

      {/* Message column, max-w-3xl, own scroll box scrolling to the end.
        *  The empty state is the Claude-style greeting + starter cards.
        *  It is vertically centred (my-auto in a min-h-full flex
        *  column), not top-aligned — top-aligned left a big empty dark
        *  gap below it on phones. */}
      <div ref={scrollRef} className="relative flex-1 overflow-y-auto overscroll-contain px-3 py-5 sm:px-4">
        {/* Faint aurora + starfield behind the empty state only —
          * the same otherworldly sky as the hero, quieter here. */}
        {messages.length === 0 && !typing && (
          <>
            <Aurora faint />
            <Starfield faint count={40} />
          </>
        )}
        <div className="relative mx-auto flex min-h-full w-full max-w-3xl flex-col space-y-6">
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
                  <div className={`nyra-orb nyra-orb-xs mt-3 shrink-0 ${sparkle && i === lastNyraIdx ? "orb-sparkle" : ""}`} aria-hidden="true" />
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
          {/* Thinking: three bouncing dots + a "Thinking…" status,
            *  like a real assistant working on the reply — never a
            *  silent instant paste. Streaming: the reply reveals
            *  word by word in its bubble above, with a small
            *  "Typing…" status underneath it, so the writing is
            *  visible the whole way through. */}
          {phase === "thinking" && (
            <div className="flex items-start gap-2">
              <div className="nyra-orb nyra-orb-xs mt-3 shrink-0" aria-hidden="true" />
              <div className="bubble-nyra flex items-center gap-2.5">
                <span className="typing-dots typing-dots-sm"><span /><span /><span /></span>
                <span className="text-xs font-semibold text-[var(--muted)]">Thinking…</span>
              </div>
            </div>
          )}
          {phase === "streaming" && streamingIdx !== null && (
            <div className="flex items-center gap-2 pl-11 text-xs font-semibold text-[var(--muted)]" aria-live="polite">
              <span className="typing-dots typing-dots-sm"><span /><span /><span /></span>
              Typing…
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
        <form className="glass mx-auto flex w-full max-w-3xl items-end gap-2 rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-[0_1px_2px_rgb(4_2_12/0.5),0_10px_28px_-14px_rgb(4_2_12/0.75)] focus-within:border-[var(--lavender)]/70 focus-within:shadow-[0_0_0_3px_rgb(192_132_252/0.15)]"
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
 *  ONLY a clean chat-bubble glyph, no text, at right-4 / bottom
 *  calc(96px + safe-area) on phones (above the 5-tab bottom nav) and
 *  bottom-5 on desktop. Small on purpose: at 54px it competed with
 *  the bottom nav and covered content. The old abstract Y mark read
 *  as the letter "Y" and looked wrong, so it is gone.
 *
 *  It is a plain LINK to /freya now. The mini chat window it used to
 *  open is DELETED (AJ, 7 Dec): it broke user interaction — its
 *  header was cut off at the top, starter cards hid behind the
 *  composer, the big purple X floated over page content — and it was
 *  unnecessary. Freya lives only on her own full page. Same
 *  hide-on-scroll-down / hide-while-menu-open / hide-while-keyboard-
 *  open behaviour as before, and it still toggles the kb-open class
 *  that hides the fixed chrome while the phone keyboard is open. */
export function FloatingFreya() {
  const [menuOpen, setMenuOpen] = useState(false);
  // Hide the launcher while scrolling down, show it on scroll up:
  // a fixed button can never cover an interactive element (e.g. a
  // bookmark star) while the page is at rest after scrolling down.
  const [scrollHidden, setScrollHidden] = useState(false);
  const pathname = usePathname();
  // Keyboard tracking (shared hook): `keyboardOpen` hides the fixed
  // chrome via the kb-open class — bottom tab bar, back-to-top —
  // otherwise it floats over the keyboard and hides content.
  const { keyboardOpen } = useKeyboard();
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
    document.documentElement.classList.toggle("kb-open", keyboardOpen);
    return () => { document.documentElement.classList.remove("kb-open"); };
  }, [keyboardOpen]);
  if (pathname === "/freya" || pathname === "/nyra" || menuOpen) return null;
  return (
    <Link href="/freya" aria-label="Chat with Freya"
      className={`fab-breathe fixed right-4 z-50 flex h-[46px] w-[46px] items-center justify-center rounded-full bg-[var(--lavender)] text-black shadow-[0_12px_30px_-8px_rgb(192_132_252/0.8)] transition-all duration-200 bottom-[calc(96px+env(safe-area-inset-bottom))] sm:right-6 lg:bottom-5 lg:h-[52px] lg:w-[52px] ${scrollHidden || keyboardOpen ? "pointer-events-none translate-y-[130px] opacity-0" : ""}`}>
      <ChatIcon size={24} />
    </Link>
  );
}
