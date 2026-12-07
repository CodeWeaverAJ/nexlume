// Firebase Auth for NexLume Google sign-in (project nexlume-afde3).
// The firebaseConfig values are public client identifiers by design —
// the security boundary is the server-side JWKS verification in
// /api/auth/google, never this config. Popup only: no signInWithRedirect
// fallback (the redirect path broke in storage-partitioned browsers:
// blank firebaseapp.com page, "missing initial state").
// The Firebase session is discarded immediately after getIdToken() —
// NexLume's own 30-day local session (src/lib/auth.ts) is the session.
import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCbXZMyVpscpFEBf-k5WusYEDhOlP5rssk",
  authDomain: "nexlume-afde3.firebaseapp.com",
  projectId: "nexlume-afde3",
  storageBucket: "nexlume-afde3.firebasestorage.app",
  messagingSenderId: "392604769572",
  appId: "1:392604769572:web:38d58f44ac99c0bd2aa7b1",
  measurementId: "G-EZJW5DPDHZ",
};

function app(): FirebaseApp {
  return getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
}

/** Sign in with Google via popup, return only the Firebase ID token.
 *  Throws a Firebase error (with .code/.message) on failure, and
 *  auth/no-email when Google returns an account with no email. */
export async function signInWithGooglePopup(): Promise<{ idToken: string; email: string }> {
  const auth = getAuth(app());
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const result = await signInWithPopup(auth, provider);
  if (!result.user.email) {
    await signOut(auth);
    const err = new Error("Google sign-in returned no email address.") as Error & { code?: string };
    err.code = "auth/no-email";
    throw err;
  }
  const idToken = await result.user.getIdToken();
  const email = result.user.email;
  await signOut(auth);
  return { idToken, email };
}
