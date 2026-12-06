"use client";
import { useState } from "react";
import { register, login, currentSession, signOut, type Session } from "../../lib/auth";
import { mergeGuestBookmarks, getBookmarks } from "../../lib/store";
import { useLang } from "../../components/LangProvider";

export default function ProfilePage() {
  const { t } = useLang();
  const [session, setSession] = useState<Session | null>(() => (typeof window === "undefined" ? null : currentSession()));
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [savedCount, setSavedCount] = useState(() => (typeof window === "undefined" ? 0 : getBookmarks().length));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = mode === "register" ? await register(email, password, name) : await login(email, password);
    if (!res.ok) { setError(res.error ?? "Something went wrong."); return; }
    mergeGuestBookmarks(email.trim().toLowerCase());
    setSession(currentSession());
    setSavedCount(getBookmarks().length);
  }

  return (
    <div className="mx-auto max-w-lg space-y-6 pt-6">
      <h1 className="text-3xl font-black text-[var(--text)]">{t("profile")}</h1>
      <p className="text-sm text-[var(--muted)]">
        Accounts stay on this device for now; cloud sync is coming. Your email and password never
        leave this device — they are stored locally, salted and hashed.
      </p>

      {session ? (
        <div className="card space-y-3 p-6">
          <p className="break-all text-lg font-bold text-[var(--text)]">Signed in as {session.email}</p>
          <p className="text-sm text-[var(--muted)]">Session valid until {new Date(session.expiresAt).toLocaleDateString()} (30 days).</p>
          <p className="text-sm text-[var(--muted)]">Bookmarks saved under this account: <b className="text-[var(--text)]">{savedCount}</b></p>
          <button type="button" className="btn-ghost px-5 py-2.5" onClick={() => { signOut(); setSession(null); setPassword(""); setEmail(""); setSavedCount(getBookmarks().length); }}>
            {t("signOut")}
          </button>
        </div>
      ) : (
        <div className="card p-6">
          <div className="mb-5 flex rounded-full border border-[var(--border)] p-1" role="group" aria-label="Auth mode">
            <button type="button" onClick={() => setMode("login")} className={`flex-1 rounded-full px-3 py-2 text-sm font-semibold ${mode === "login" ? "bg-[var(--accent)] text-white" : "text-[var(--muted)]"}`}>Sign in</button>
            <button type="button" onClick={() => setMode("register")} className={`flex-1 rounded-full px-3 py-2 text-sm font-semibold ${mode === "register" ? "bg-[var(--accent)] text-white" : "text-[var(--muted)]"}`}>Create account</button>
          </div>
          <form onSubmit={submit} className="space-y-4">
            {mode === "register" && (
              <div>
                <label htmlFor="p-name" className="mb-1 block text-sm font-semibold text-[var(--text)]">Display name</label>
                <input id="p-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="AJ"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--text)] outline-none focus:border-[var(--accent)]" />
              </div>
            )}
            <div>
              <label htmlFor="p-email" className="mb-1 block text-sm font-semibold text-[var(--text)]">Email</label>
              <input id="p-email" required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--text)] outline-none focus:border-[var(--accent)]" />
            </div>
            <div>
              <label htmlFor="p-pass" className="mb-1 block text-sm font-semibold text-[var(--text)]">Password</label>
              <input id="p-pass" required type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--text)] outline-none focus:border-[var(--accent)]" />
            </div>
            {error && <p className="text-sm text-red-400" role="alert">{error}</p>}
            <button type="submit" className="btn-primary w-full px-5 py-2.5">
              {mode === "register" ? "Create account" : t("signIn")}
            </button>
          </form>
          <p className="mt-4 text-xs text-[var(--muted)]">
            Local mode: this account exists only in this browser on this device. Google sign-in is not available yet.
          </p>
        </div>
      )}
    </div>
  );
}
