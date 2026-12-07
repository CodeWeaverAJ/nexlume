import type { Metadata, Viewport } from "next";
import { Archivo, Manrope } from "next/font/google";
import "./globals.css";
import { LangProvider } from "../components/LangProvider";
import { Header, MobileNav } from "../components/Header";
import { Footer } from "../components/Footer";
import { FloatingFreya } from "../components/NyraChat";
import { BackToTop } from "../components/BackToTop";
import { MainShell } from "../components/MainShell";
import { ViewTransitionNav } from "../components/ViewTransitionNav";

/* Canonical fonts: Archivo (display) + Manrope (body), self-hosted by
 * next/font at build time — no Google Fonts dependency at runtime. */
const archivo = Archivo({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800", "900"], variable: "--font-display" });
const manrope = Manrope({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-body" });

/* Favicon: the NexMark SVG on a #090714 rounded rect, as a data URI —
 * the original's client/index.html carries the same mark. */
const FAVICON =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#090714"/><g transform="translate(8,8)"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a78bfa"/><stop offset="0.55" stop-color="#8b5cf6"/><stop offset="1" stop-color="#6d28d9"/></linearGradient></defs><rect x="9" y="9" width="7" height="30" rx="3.5" fill="url(#g)"/><rect x="32" y="9" width="7" height="30" rx="3.5" fill="url(#g)"/><line x1="12.5" y1="15.5" x2="35.5" y2="32.5" stroke="url(#g)" stroke-width="6.5" stroke-linecap="round"/><circle cx="24" cy="24" r="2.6" fill="#22d3ee"/></g></svg>`,
  );

export const metadata: Metadata = {
  title: "NexLume — Explore Beyond Limits.",
  description: "Your gateway to the digital universe. Find websites, tools and AI — all from one place. 237 hand-picked websites. Made by AJ.",
  icons: { icon: FAVICON },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f4fc" },
    { media: "(prefers-color-scheme: dark)", color: "#090714" },
  ],
  /* resizes-content: when the on-screen keyboard opens, the LAYOUT
   * viewport shrinks to the visible area instead of the keyboard
   * overlaying it — so 100dvh always equals the area above the keys
   * and the Freya composer sits flush above them with no dead gap
   * underneath (AJ's phone screenshot showed a big empty gap because
   * the old overlays-content behaviour left the chat sized from a
   * stale visualViewport measurement in Brave). Browsers that don't
   * support this fall back to overlays-content, where the JS
   * visualViewport tracking in NyraChat sizes the chat instead. */
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${archivo.variable} ${manrope.variable}`}>
      <body>
        <LangProvider>
          <ViewTransitionNav />
          <Header />
          {/* Mobile bottom clearance lives in MainShell now: 180px on
              phones so the floating Freya button (top edge 150px above
              the viewport bottom) never covers content; the Freya chat
              page is full-screen with no padding at all. */}
          <MainShell>{children}</MainShell>
          <Footer />
          <MobileNav />
          <FloatingFreya />
          <BackToTop />
        </LangProvider>
      </body>
    </html>
  );
}
