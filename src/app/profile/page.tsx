"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { register, login, currentSession, currentDisplayName, signOut, type Session } from "../../lib/auth";
import { mergeGuestBookmarks } from "../../lib/store";
import { NexMark } from "../../components/Icons";

/** Canonical AuthPage: centred max-w-md card, NexMark 34 + NEXLUME,
 *  Sign in / Create account tabs, email + password only (register adds
 *  "Your name"), NO Google button — with the explicit on-page note that
 *  Google sign-in isn't available yet. Signed-in view shows the avatar
 *  initial, "You're signed in", name · email, My bookmarks / Sign out.
 *  Accounts are local to this device (no NexLume account server yet);
 *  on success the page navigates to Bookmarks. */
export default function ProfilePage() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(() => (typeof window === "undefined" ? null : currentSession()));
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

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
    currentDisplayName().then(setDisplayName);
    router.push("/bookmarks");
  }

  return (
    <div className="mx-auto max-w-md pt-6 lg:pt-10">
      <Link href="/" className="text-sm text-[var(--muted)] hover:text-[var(--text)]">← Browse without an account</Link>
      <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[0_1px_2px_rgb(4_2_12/0.5),0_10px_28px_-14px_rgb(4_2_12/0.75)]">
        <p className="flex items-center gap-2">
          <NexMark size={34} />
          <span className="font-display text-xl font-black tracking-[0.05em] text-[var(--text)]">NEXLUME</span>
        </p>

        {session ? (
          <div className="mt-6 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent)] text-2xl font-black text-white">
              {(displayName ?? session.email).charAt(0).toUpperCase()}
            </span>
            <h1 className="font-display mt-4 text-2xl font-extrabold text-[var(--text)]">You&apos;re signed in</h1>
            <p className="mt-1 break-all text-sm text-[var(--muted)]">{displayName ?? session.email.split("@")[0]} · {session.email}</p>
            <p className="mt-2 text-sm text-[var(--muted)]">Your bookmarks save to this account. Sign in with the same email anywhere and they&apos;re there.</p>
            <div className="mt-5 flex gap-2">
              <Link href="/bookmarks" className="btn-primary flex-1 px-4 py-2.5 text-sm">My bookmarks</Link>
              <button type="button" className="btn-ghost px-4 py-2.5 text-sm" onClick={() => { signOut(); setSession(null); setDisplayName(null); }}>
                Sign out
              </button>
            </div>
          </div>
        ) : (
          <>
            <h1 className="font-display mt-5 text-2xl font-extrabold text-[var(--text)]">
              {mode === "login" ? "Sign in" : "Create your account"}
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {mode === "login"
                ? "Welcome back — your personal bookmarks are saved to your email account."
                : "One account for your bookmarks. Anything you starred as a guest on this device moves into your account automatically."}
            </p>
            <div className="mt-5 grid grid-cols-2 rounded-xl bg-[var(--bg)] p-1" role="group" aria-label="Auth mode">
              <button type="button" onClick={() => { setMode("login"); setError(""); }}
                className={`min-h-11 rounded-xl px-3 py-2 text-sm font-semibold ${mode === "login" ? "bg-[var(--accent)] text-white" : "text-[var(--muted)]"}`}>
                Sign in
              </button>
              <button type="button" onClick={() => { setMode("register"); setError(""); }}
                className={`min-h-11 rounded-xl px-3 py-2 text-sm font-semibold ${mode === "register" ? "bg-[var(--accent)] text-white" : "text-[var(--muted)]"}`}>
                Create account
              </button>
            </div>
            <form onSubmit={submit} className="mt-5 space-y-4">
              {mode === "register" && (
                <div>
                  <label htmlFor="p-name" className="mb-1 block text-sm font-semibold text-[var(--text)]">Your name</label>
                  <input id="p-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="What should NexLume call you?"
                    className="min-h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 text-base text-[var(--text)] outline-none focus:border-[var(--accent)]" />
                </div>
              )}
              <div>
                <label htmlFor="p-email" className="mb-1 block text-sm font-semibold text-[var(--text)]">Email</label>
                <input id="p-email" required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com"
                  className="min-h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 text-base text-[var(--text)] outline-none focus:border-[var(--accent)]" />
              </div>
              <div>
                <label htmlFor="p-pass" className="mb-1 block text-sm font-semibold text-[var(--text)]">Password</label>
                <input id="p-pass" required type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === "login" ? "Your password" : "At least 6 characters"}
                  className="min-h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 text-base text-[var(--text)] outline-none focus:border-[var(--accent)]" />
              </div>
              {error && <p className="text-sm font-bold text-[var(--cyan)]" role="alert">{error}</p>}
              <button type="submit" disabled={busy} className="btn-primary min-h-12 w-full px-5 py-2.5 disabled:opacity-60">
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
            <p className="mt-4 text-xs leading-relaxed text-[var(--muted)]">
              One-tap “Sign in with Google” isn&apos;t available yet — it needs a registered Google sign-in app,
              which NexLume doesn&apos;t have. Any email works for an account here, Gmail included.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
              No account needed to browse — login is only for personal bookmarks. Your password is stored only as a
              salted hash, never in plain text. Accounts live on this device for now; cloud sync is coming.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
