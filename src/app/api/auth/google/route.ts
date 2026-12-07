import { NextRequest, NextResponse } from "next/server";

// POST /api/auth/google — verify a Firebase ID token server-side and
// return the verified email + display name. The client sends ONLY the
// ID token; email/name are taken ONLY from the verified claims, never
// from anything the client claims. Mirrors the Muse artifact's
// verifyFirebaseIdToken (server/src/actions.ts): RS256 signature against
// Google's JWKS, issuer/audience/expiry/subject/email checks for project
// nexlume-afde3. The Next.js port has no server user/session store
// (auth is localStorage, see src/lib/auth.ts), so this route only proves
// the token is genuine at sign-in time; the client then starts NexLume's
// own 30-day local session for that verified email. A claimed email
// alone can never get a session through this route.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const FIREBASE_PROJECT_ID = "nexlume-afde3";
const JWKS_URL = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
const ISSUER = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;

type Jwk = { kid: string; kty: string; n: string; e: string };
let jwksCache: { keys: Jwk[]; fetchedAt: number } | null = null;

async function fetchJwks(force = false): Promise<Jwk[]> {
  if (!force && jwksCache && Date.now() - jwksCache.fetchedAt < 60 * 60 * 1000) return jwksCache.keys;
  const res = await fetch(JWKS_URL, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error("Could not fetch Google's signing keys.");
  const data = (await res.json()) as { keys?: Jwk[] };
  const keys = Array.isArray(data.keys) ? data.keys : [];
  jwksCache = { keys, fetchedAt: Date.now() };
  return keys;
}

function b64urlToBytes(s: string): Uint8Array {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
  const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function b64urlToJson(s: string): Record<string, unknown> {
  return JSON.parse(new TextDecoder().decode(b64urlToBytes(s))) as Record<string, unknown>;
}

async function verifyFirebaseIdToken(idToken: string): Promise<{ email: string; displayName: string; uid: string }> {
  const parts = idToken.split(".");
  if (parts.length !== 3) throw new Error("Invalid ID token.");
  const header = b64urlToJson(parts[0]);
  if (header.alg !== "RS256" || typeof header.kid !== "string" || !header.kid) {
    throw new Error("Invalid ID token header.");
  }
  let keys = await fetchJwks();
  let jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) {
    keys = await fetchJwks(true);
    jwk = keys.find((k) => k.kid === header.kid);
  }
  if (!jwk) throw new Error("Unknown signing key.");
  const key = await crypto.subtle.importKey(
    "jwk",
    { kty: "RSA", n: jwk.n, e: jwk.e, alg: "RS256", ext: true },
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"],
  );
  const signingInput = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
  const signature = b64urlToBytes(parts[2]);
  // b64urlToBytes builds a fresh Uint8Array over a fresh ArrayBuffer, so
  // .buffer is a plain ArrayBuffer (what subtle.verify's BufferSource wants).
  const valid = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, signature.buffer as ArrayBuffer, signingInput);
  if (!valid) throw new Error("Invalid ID token signature.");
  const claims = b64urlToJson(parts[1]);
  if (claims.iss !== ISSUER) throw new Error("Invalid ID token issuer.");
  if (claims.aud !== FIREBASE_PROJECT_ID) throw new Error("Invalid ID token audience.");
  const now = Math.floor(Date.now() / 1000);
  if (typeof claims.exp !== "number" || claims.exp <= now) throw new Error("ID token has expired.");
  if (typeof claims.iat === "number" && claims.iat > now + 300) throw new Error("Invalid ID token.");
  if (typeof claims.sub !== "string" || !claims.sub) throw new Error("Invalid ID token subject.");
  if (typeof claims.email !== "string" || !claims.email.includes("@")) throw new Error("Invalid ID token email.");
  const email = (claims.email as string).trim().toLowerCase();
  const displayName = typeof claims.name === "string" ? claims.name.trim().slice(0, 120) : "";
  return { email, displayName, uid: claims.sub as string };
}

export async function POST(req: NextRequest) {
  let body: { idToken?: unknown };
  try {
    body = (await req.json()) as { idToken?: unknown };
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }
  const idToken = typeof body.idToken === "string" ? body.idToken : "";
  if (idToken.length < 10 || idToken.length > 8192) {
    return NextResponse.json({ ok: false, error: "Invalid ID token." }, { status: 400 });
  }
  try {
    const verified = await verifyFirebaseIdToken(idToken);
    return NextResponse.json({ ok: true, email: verified.email, name: verified.displayName });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Google sign-in verification failed.";
    return NextResponse.json({ ok: false, error: message }, { status: 401 });
  }
}
