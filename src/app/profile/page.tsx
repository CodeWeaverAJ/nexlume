"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { register, login, googleSignIn, currentSession, currentDisplayName, signOut, type Session } from "../../lib/auth";
import { mergeGuestBookmarks, getBookmarks, guestId } from "../../lib/store";
import { useLang, LANGS } from "../../components/LangProvider";
import { NexMark, BookmarkIcon, ChatIcon } from "../../components/Icons";
import { BackButton } from "../../components/BackButton";
import { ProgressPanel } from "../../components/ProgressPanel";

/** Profile — a modern account page in the Midnight Aurora style.
 *  Signed out: "Continue with Google" at the top (Firebase popup only,
 *  server-verified in /api/auth/google), then email + password
 *  (register adds "Your name"). Signed in: identity card (avatar, name,
 *  email, "Signed in" status), real stats (bookmarks saved, interface
 *  language) and real actions (My bookmarks, Chat with Freya, Sign
 *  out). Nothing here is invented: no fake stats, no backend features.
 *  Accounts live on this device; on success the page goes to Bookmarks. */

/** The Google "G" mark (standard four-colour version). */
function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303C33.654 32.657 29.223 36 24 36c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
      <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
      <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
      <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z" />
    </svg>
  );
}
export default function ProfilePage() {
  const router = useRouter();
  const { lang } = useLang();
  const langLabel = (LANGS.find((l) => l.code === lang) ?? LANGS[0]).label;
  // Starts signed-out — the same as the server renders — and the saved
  // session loads in an effect after mount. Reading it during the first
  // render made the two disagree for every signed-in visitor (sign-in
  // form vs account view), which React logs as a hydration error.
  const [session, setSession] = useState<Session | null>(null);
  useEffect(() => { setSession(currentSession()); }, []);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [bookmarkCount, setBookmarkCount] = useState(0);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);

  // Google sign-in (Firebase popup only — no redirect fallback; the
  // redirect path broke in storage-partitioned browsers). Only the
  // Firebase ID token leaves the device; /api/auth/google verifies it
  // against Google's keys and returns the verified email/name, which is
  // all this page trusts. Full Firebase errors are shown as-is.
  async function handleGoogle() {
    setError("");
    setGoogleBusy(true);
    try {
      const { signInWithGooglePopup } = await import("../../lib/firebase");
      const { idToken } = await signInWithGooglePopup();
      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken, guestId: guestId() }),
      });
      const data = (await res.json()) as { ok?: boolean; email?: string; name?: string; error?: string };
      if (!res.ok || !data.ok || !data.email) throw new Error(data.error ?? "Google sign-in failed.");
      const r = await googleSignIn(data.email, data.name ?? "");
      if (!r.ok) throw new Error(r.error ?? "Google sign-in failed.");
      mergeGuestBookmarks(data.email);
      setSession(currentSession());
      router.push("/bookmarks");
    } catch (e) {
      const err = e as { code?: string; message?: string };
      setError(err.code ? `${err.code} — ${err.message ?? "Google sign-in failed."}` : (err.message ?? "Google sign-in failed."));
    } finally {
      setGoogleBusy(false);
    }
  }

  // Load the saved name + bookmark count whenever the session changes —
  // the signed-in view used to show only the email initial until the
  // user signed in again in the same visit.
  useEffect(() => {
    if (!session) { setDisplayName(null); setBookmarkCount(getBookmarks().length); return; }
    currentDisplayName().then(setDisplayName);
    setBookmarkCount(getBookmarks().length);
  }, [session]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const mail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
      setError("Enter a valid email address — your bookmarks save to this email.");
      return;
    }
    if (!password) { setError("Enter your password."); return; }
    if (mode === "register" && password.length < 6) {
      setError("Password needs at least 6 characters.");
      return;
    }
    setBusy(true);
    const res = mode === "register" ? await register(mail, password, name.trim()) : await login(mail, password);
    setBusy(false);
    if (!res.ok) { setError(res.error ?? "Something went wrong."); return; }
    mergeGuestBookmarks(mail);
    setSession(currentSession());
    router.push("/bookmarks");
  }

  const inputCls =
    "min-h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 text-base text-[var(--text)] outline-none transition-all placeholder:text-[var(--faint)] focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_rgb(139_92_246/0.18)]";

  return (
    <div className="mx-auto max-w-md pt-6 lg:pt-10">
      <BackButton />
      <div className="mt-4 overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-[0_1px_2px_rgb(4_2_12/0.5),0_10px_28px_-14px_rgb(4_2_12/0.75)] glass">
        {/* Brand band — the same violet wash as the hero, so the page
          * reads as part of NexLume instead of a bare form. */}
        <div className="relative border-b border-[var(--border)] bg-[radial-gradient(ellipse_80%_120%_at_50%_0%,rgb(139_92_246/0.22),transparent_70%)] px-6 pb-5 pt-6">
          <p className="flex items-center gap-2">
            <NexMark size={34} />
            <span className="font-display text-xl font-black tracking-[0.05em] text-[var(--text)]">NEXLUME</span>
          </p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            {session ? "Your account" : mode === "login" ? "Keep your bookmarks with you" : "Create your account"}
          </p>
        </div>

        <div className="p-6">
          {session ? (
            <div>
              {/* Identity: avatar with a violet ring, name, email, and a
                * live "Signed in" status pill. */}
              <div className="flex items-center gap-4">
                <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#8b5cf6] to-[#6d28d9] text-3xl font-black text-white ring-4 ring-[var(--accent-soft)]">
                  {(displayName ?? session.email).charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <h1 className="font-display break-words text-2xl font-extrabold leading-tight text-[var(--text)]">
                    {displayName ?? session.email.split("@")[0]}
                  </h1>
                  <p className="mt-0.5 break-all text-sm text-[var(--muted)]">{session.email}</p>
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[rgba(34,197,94,0.14)] px-2.5 py-1 text-xs font-bold text-[#4ade80]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#4ade80]" aria-hidden="true" /> Signed in
                  </p>
                </div>
              </div>

              {/* Real stats only: bookmarks actually saved on this
                * device, and the interface language actually in use. */}
              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 transition-colors hover:border-[var(--accent)]">
                  <p className="font-display text-2xl font-black text-[var(--text)]">{bookmarkCount}</p>
                  <p className="mt-0.5 text-xs font-semibold text-[var(--muted)]">Bookmarks saved</p>
                </div>
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 transition-colors hover:border-[var(--accent)]">
                  <p className="font-display truncate text-2xl font-black text-[var(--text)]">{langLabel}</p>
                  <p className="mt-0.5 text-xs font-semibold text-[var(--muted)]">Language</p>
                </div>
              </div>
              <p className="mt-3 pr-16 text-sm leading-relaxed text-[var(--muted)]">
                Your bookmarks save to this account. Sign in with the same email anywhere and they&apos;re there.
              </p>

              <div className="mt-5 space-y-2">
                <Link href="/bookmarks" className="btn-primary min-h-12 w-full px-4 py-2.5 text-sm transition-transform active:scale-[0.98]">
                  <BookmarkIcon size={16} /> My bookmarks
                </Link>
                <div className="flex gap-2">
                  <Link href="/freya" className="btn-ghost min-h-12 flex-1 px-4 py-2.5 text-sm transition-transform active:scale-[0.98]">
                    <ChatIcon size={16} /> Chat with Freya
                  </Link>
                  <button type="button" className="btn-ghost min-h-12 flex-1 px-4 py-2.5 text-sm transition-transform active:scale-[0.98]"
                    onClick={() => { signOut(); setSession(null); setDisplayName(null); }}>
                    Sign out
                  </button>
                </div>
              </div>
              {/* Streak, XP + level, collections — real counts from this device. */}
              <ProgressPanel />
            </div>
          ) : (
            <>
              <h1 className="font-display text-2xl font-extrabold text-[var(--text)]">
                {mode === "login" ? "Sign in" : "Create your account"}
              </h1>
              <p className="mt-1 text-sm text-[var(--muted)]">
                {mode === "login"
                  ? "Welcome back — your personal bookmarks are saved to your email account."
                  : "One account for your bookmarks. Anything you starred as a guest on this device moves into your account automatically."}
              </p>
              <button
                type="button"
                onClick={handleGoogle}
                disabled={googleBusy || busy}
                className="mt-5 flex min-h-12 w-full items-center justify-center gap-2.5 rounded-xl border border-[var(--border)] bg-white px-5 py-2.5 text-sm font-bold text-[#1f1f1f] transition-transform active:scale-[0.98] disabled:opacity-60"
              >
                <GoogleMark />
                {googleBusy ? "Opening Google…" : "Continue with Google"}
              </button>
              <div className="mt-4 flex items-center gap-3" aria-hidden="true">
                <span className="h-px flex-1 bg-[var(--border)]" />
                <span className="text-xs font-semibold text-[var(--muted)]">OR WITH EMAIL</span>
                <span className="h-px flex-1 bg-[var(--border)]" />
              </div>
              <div className="mt-4 grid grid-cols-2 rounded-xl bg-[var(--bg)] p-1" role="group" aria-label="Auth mode">
                <button type="button" onClick={() => { setMode("login"); setError(""); }}
                  className={`min-h-11 rounded-xl px-3 py-2 text-sm font-semibold transition-all ${mode === "login" ? "bg-[var(--accent)] text-white shadow-[0_4px_14px_-4px_rgb(139_92_246/0.7)]" : "text-[var(--muted)] hover:text-[var(--text)]"}`}>
                  Sign in
                </button>
                <button type="button" onClick={() => { setMode("register"); setError(""); }}
                  className={`min-h-11 rounded-xl px-3 py-2 text-sm font-semibold transition-all ${mode === "register" ? "bg-[var(--accent)] text-white shadow-[0_4px_14px_-4px_rgb(139_92_246/0.7)]" : "text-[var(--muted)] hover:text-[var(--text)]"}`}>
                  Create account
                </button>
              </div>
              <form onSubmit={submit} className="mt-5 space-y-4">
                {mode === "register" && (
                  <div>
                    <label htmlFor="p-name" className="mb-1 block text-sm font-semibold text-[var(--text)]">Your name</label>
                    <input id="p-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="What should NexLume call you?"
                      className={inputCls} />
                  </div>
                )}
                <div>
                  <label htmlFor="p-email" className="mb-1 block text-sm font-semibold text-[var(--text)]">Email</label>
                  <input id="p-email" required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com"
                    className={inputCls} />
                </div>
                <div>
                  <label htmlFor="p-pass" className="mb-1 block text-sm font-semibold text-[var(--text)]">Password</label>
                  <input id="p-pass" required type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === "login" ? "Your password" : "At least 6 characters"}
                    className={inputCls} />
                </div>
                {error && (
                  <p className="rounded-xl border border-[rgba(248,113,113,0.4)] bg-[rgba(248,113,113,0.1)] px-3 py-2 text-sm font-semibold text-[#fca5a5]" role="alert">
                    {error}
                  </p>
                )}
                <button type="submit" disabled={busy} className="btn-primary min-h-12 w-full px-5 py-2.5 transition-transform active:scale-[0.98] disabled:opacity-60">
                  {busy ? "One moment…" : mode === "register" ? "Create account" : "Sign in"}
                </button>
              </form>
              <p className="mt-4 text-center text-sm text-[var(--muted)]">
                {mode === "login" ? (
                  <>New to NexLume? <button type="button" onClick={() => setMode("register")} className="font-semibold text-[var(--accent)] hover:underline">Create an account</button></>
                ) : (
                  <>Already have an account? <button type="button" onClick={() => setMode("login")} className="font-semibold text-[var(--accent)] hover:underline">Sign in</button></>
                )}
              </p>
              {/* Fine print runs full-width: at first view on a phone
                * these lines land in the band where the floating Freya
                * button rests (bottom-right, 46px + right-4), so they
                * carry right clearance and no word can hide under it. */}
              <p className="mt-4 pr-16 text-xs leading-relaxed text-[var(--muted)]">
                Google sign-in is available — tap Continue with Google above, or use any email here, Gmail included.
              </p>
              <p className="mt-2 pr-16 text-xs leading-relaxed text-[var(--muted)]">
                No account needed to browse — signing in only saves your bookmarks. Your password is never
                stored in plain text, and accounts currently live on this device.
              </p>
            </>
          )}
        </div>
      </div>
      {/* Progress lives on this device whether signed in or not. */}
      <ProgressPanel />
    </div>
  );
}
