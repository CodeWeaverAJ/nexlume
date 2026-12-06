"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useLang } from "./LangProvider";
import { adjustMood, isAdultUnlocked, lsGet, lsSet, setAdultUnlocked } from "../lib/store";
import { SendIcon, LockIcon, PlayIcon, ExternalIcon } from "./Icons";
import { AdultUnlockModal } from "./AdultGate";
import { SiteLogo, clampWords } from "./SiteLogo";
import type { SiteLite } from "./SiteCard";

export type MediaItem = { kind: "video" | "news"; title: string; url: string; embedUrl?: string; snippet?: string; source?: string; thumbnailUrl?: string; thumbRatio?: "16:9" | "4:3" };
export type NyraMsg = { role: "user" | "nyra"; text: string; picks?: SiteLite[]; media?: MediaItem[] };

const HISTORY_KEY = "nexlume:nyraHistory";
const FACTS_KEY = "nexlume:nyraFacts";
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

const SUGGESTIONS = ["Play a song", "I'm bored", "Latest news", "Surprise me"];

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
function VideoCard({ item, playing, onPlay }: { item: MediaItem; playing: boolean; onPlay: () => void }) {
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
    <div className="mx-auto w-full max-w-[540px] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
      {item.kind === "video" && item.embedUrl && videoId && !playing ? (
        <button
          type="button"
          onClick={onPlay}
          className="relative block aspect-video w-full"
          aria-label={`Play ${item.title}`}
        >
          <img ref={imgRef} src={thumb?.url ?? ""} alt="" loading="lazy" onError={() => { if (thumbIdx < candidates.current.length - 1) setThumbIdx((i) => i + 1); }} className={`h-full w-full bg-black ${thumb?.ratio === "4:3" ? "object-contain" : "object-cover"}`} />
          <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-black/60 text-white">
              <PlayIcon size={22} />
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
        <a href={item.url} target="_blank" rel="noopener noreferrer" className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)]">
          {item.kind === "video" ? <><PlayIcon size={13} /> Watch on YouTube</> : <>{item.source ?? "Read more"} <ExternalIcon size={12} /></>}
        </a>
      </div>
    </div>
  );
}

export function NyraChat({ compact = false }: { compact?: boolean }) {
  const { t } = useLang();
  const GREETING = (() => {
    if (typeof window === "undefined") return "Hey, I'm NYRA — your NexLume companion. Ask me for a website, a song to play, or today's news, and I'll find it for you.";
    const facts = lsGet<NyraFacts>(FACTS_KEY, {});
    return facts.name
      ? `Hey ${facts.name}! Good to see you again. Ask me for a website, a song to play, or today's news, and I'll find it for you.`
      : "Hey, I'm NYRA — your NexLume companion. Ask me for a website, a song to play, or today's news, and I'll find it for you.";
  })();
  const [messages, setMessages] = useState<NyraMsg[]>(() => {
    if (typeof window === "undefined") return [{ role: "nyra", text: GREETING }];
    const saved = lsGet<NyraMsg[]>(HISTORY_KEY, []);
    return saved.length > 0 ? saved : [{ role: "nyra", text: GREETING }];
  });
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
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages, typing]);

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

  return (
    <div className={`flex flex-col ${compact ? "h-[70vh]" : "h-[calc(100dvh-220px)] min-h-[480px]"}`}>
      <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3">
        <div className="nyra-orb nyra-orb-sm" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="font-bold text-[var(--text)]">NYRA <span className="ml-1 rounded-full bg-[var(--surface2)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent)]">LIVE AI</span></p>
          <p className="truncate text-xs text-[var(--muted)]">Your intelligent companion.</p>
        </div>
        {/* Small lock chip only — no big warning panel in chat.
          *  Unlocking is NOT a single tap: it opens the age-confirmation
          *  step (date of birth + explicit 18+ confirmation). Locking again
          *  is still one tap. */}
        <button
          type="button"
          onClick={() => { setMessages([{ role: "nyra", text: GREETING }]); setPlayingKey(null); }}
          className="inline-flex shrink-0 items-center rounded-full border border-[var(--border)] px-2 py-1 text-[11px] font-semibold text-[var(--muted)] hover:text-[var(--text)]"
          title="Clear this chat"
        >
          Clear
        </button>
        <button
          type="button"
          onClick={() => { if (locked) { setShowUnlock(true); } else { setAdultUnlocked(false); setLocked(true); } }}
          className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-1 text-[11px] font-semibold ${locked ? "border-red-500/50 text-red-400" : "border-[var(--accent)] text-[var(--accent)]"}`}
          title={locked ? "Adults Only is locked for this visit" : "Adults Only unlocked for this visit — tap to lock again"}
        >
          <LockIcon size={12} /> {locked ? "18+ locked" : "18+ unlocked"}
        </button>
        {showUnlock && <AdultUnlockModal onUnlocked={() => { setShowUnlock(false); setLocked(false); }} onClose={() => setShowUnlock(false)} />}
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            {/* Media messages get the full bubble width: a shrink-wrapped
              * bubble sized itself to the short reply text, squeezing video
              * cards into a ~300px column on wide screens. */}
            <div className={`min-w-0 ${m.media && m.media.length > 0 ? "w-full max-w-[85%]" : "max-w-[85%]"} ${m.role === "user" ? "bubble-user" : "bubble-nyra"}`}>
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{m.text}</p>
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
                    return <VideoCard key={j} item={item} playing={playingKey === key} onPlay={() => setPlayingKey(key)} />;
                  })}
                </div>
              )}
            </div>
          </div>
        ))}
        {typing && (
          <div className="flex justify-start"><div className="bubble-nyra typing-dots" aria-label="NYRA is typing"><span /><span /><span /></div></div>
        )}
        <div ref={endRef} />
      </div>

      {messages.length <= 1 && (
        <div className="flex flex-wrap gap-2 px-3 pb-1 pt-3">
          {SUGGESTIONS.map((s) => (
            <button key={s} type="button" onClick={() => send(s)} disabled={typing}
              className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--text)] disabled:opacity-40">
              {s}
            </button>
          ))}
        </div>
      )}
      <form className="flex gap-2 border-t border-[var(--border)] p-3" onSubmit={(e) => { e.preventDefault(); send(input); }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t("typeMessage")}
          aria-label={t("typeMessage")}
          className="min-w-0 flex-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm text-[var(--text)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)]"
        />
        <button type="submit" disabled={!input.trim() || typing} aria-label={t("send")} className="btn-primary shrink-0 rounded-full p-2.5 disabled:opacity-40">
          <SendIcon size={17} />
        </button>
      </form>
    </div>
  );
}

/** Floating NYRA button (bottom-right) opening a compact chat on every page except /nyra. */
export function FloatingNyra() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  if (pathname === "/nyra") return null;
  return (
    <>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-label="Chat with NYRA"
        className="fixed bottom-24 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent)] text-white shadow-lg shadow-violet-500/30 md:bottom-6">
        <span className="nyra-orb nyra-orb-xs" aria-hidden="true" />
      </button>
      {open && (
        <div className="card fixed bottom-36 right-4 z-40 w-[calc(100vw-2rem)] max-w-md overflow-hidden md:bottom-24">
          <NyraChat compact />
        </div>
      )}
    </>
  );
}
