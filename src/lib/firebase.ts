// Firebase Auth for NexLume Google sign-in (project nexlume-afde3).
// The firebaseConfig values now come from env vars (no secrets in the repo) —
// the security boundary is the server-side JWKS verification in
// /api/auth/google, never this config. Popup only: no signInWithRedirect
// fallback (the redirect path broke in storage-partitioned browsers:
// blank firebaseapp.com page, "missing initial state").
// The Firebase session is discarded immediately after getIdToken() —
// NexLume's own 30-day local session (src/lib/auth.ts) is the session.
import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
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
