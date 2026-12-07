// Local-mode auth (per device). Honest by design: accounts stay on this device
// for now; cloud sync is coming. The storage layer is an adapter interface so
// Supabase can plug in later — see README.md for the exact Supabase steps.
// Passwords are salted SHA-256 (WebCrypto). Sessions last 30 days.
export type UserRecord = { email: string; salt: string; hash: string; createdAt: string; name: string; provider?: "google" | "email" };
export type Session = { email: string; token: string; expiresAt: number };

export interface AuthStore {
  getUser(email: string): Promise<UserRecord | null>;
  saveUser(u: UserRecord): Promise<void>;
  listUsers(): Promise<UserRecord[]>;
}

const USERS_KEY = "nexlume:users";
const SESSION_KEY = "nexlume:session";

export class LocalAuthStore implements AuthStore {
  async getUser(email: string): Promise<UserRecord | null> {
    const users = this.read();
    return users.find((u) => u.email.toLowerCase() === email.toLowerCase()) ?? null;
  }
  async saveUser(u: UserRecord): Promise<void> {
    const users = this.read().filter((x) => x.email.toLowerCase() !== u.email.toLowerCase());
    users.push(u);
    try { localStorage.setItem(USERS_KEY, JSON.stringify(users)); } catch { /* ignore */ }
  }
  async listUsers(): Promise<UserRecord[]> { return this.read(); }
  private read(): UserRecord[] {
    try { return JSON.parse(localStorage.getItem(USERS_KEY) ?? "[]") as UserRecord[]; }
    catch { return []; }
  }
}

export const authStore: AuthStore = new LocalAuthStore();

async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function register(email: string, password: string, name: string): Promise<{ ok: boolean; error?: string }> {
  email = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Enter a valid email address." };
  if (password.length < 6) return { ok: false, error: "Password must be at least 6 characters." };
  if (await authStore.getUser(email)) return { ok: false, error: "An account with this email already exists on this device." };
  const salt = Math.random().toString(36).slice(2) + Date.now().toString(36);
  const hash = await sha256Hex(salt + ":" + password);
  await authStore.saveUser({ email, salt, hash, createdAt: new Date().toISOString(), name: name.trim() || email.split("@")[0], provider: "email" });
  startSession(email);
  return { ok: true };
}

/** Google sign-in: the email here must come from the server-verified
 *  Firebase ID token (POST /api/auth/google) — never from a client
 *  claim. One account per email across Google and email login: a Google
 *  sign-in for an existing email account signs into that same account.
 *  Google-only accounts get an unguessable placeholder hash, so
 *  email/password login can never match them. */
export async function googleSignIn(email: string, name: string): Promise<{ ok: boolean; error?: string }> {
  email = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Google sign-in returned no email address." };
  const existing = await authStore.getUser(email);
  if (!existing) {
    const placeholder = "google-only:" + Math.random().toString(36).slice(2) + Date.now().toString(36) + Math.random().toString(36).slice(2);
    await authStore.saveUser({ email, salt: "", hash: placeholder, createdAt: new Date().toISOString(), name: name.trim() || email.split("@")[0], provider: "google" });
  } else if (!existing.name?.trim() || existing.name.trim() === email.split("@")[0]) {
    await authStore.saveUser({ ...existing, name: name.trim() || existing.name });
  }
  startSession(email);
  return { ok: true };
}

export async function login(email: string, password: string): Promise<{ ok: boolean; error?: string }> {
  email = email.trim().toLowerCase();
  const u = await authStore.getUser(email);
  if (!u) return { ok: false, error: "No account with this email on this device. Register first." };
  if (u.provider === "google") return { ok: false, error: "This account uses Google sign-in — tap Continue with Google instead." };
  const hash = await sha256Hex(u.salt + ":" + password);
  if (hash !== u.hash) return { ok: false, error: "Wrong password." };
  startSession(email);
  return { ok: true };
}

function startSession(email: string) {
  const session: Session = {
    email,
    token: Math.random().toString(36).slice(2) + Date.now().toString(36),
    expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000,
  };
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    localStorage.setItem("nexlume:sessionEmail", email);
  } catch { /* ignore */ }
}

export function currentSession(): Session | null {
  try {
    const s = JSON.parse(localStorage.getItem(SESSION_KEY) ?? "null") as Session | null;
    if (!s || s.expiresAt < Date.now()) return null;
    return s;
  } catch { return null; }
}

/** Display name for the signed-in account (falls back to the email prefix). */
export async function currentDisplayName(): Promise<string | null> {
  const s = currentSession();
  if (!s) return null;
  const u = await authStore.getUser(s.email);
  return u?.name?.trim() || s.email.split("@")[0] || null;
}

export function signOut() {
  try {
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem("nexlume:sessionEmail");
  } catch { /* ignore */ }
}
