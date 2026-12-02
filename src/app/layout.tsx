import type { Metadata } from "next";
import "./globals.css";
import { LangProvider } from "../components/LangProvider";
import { Header, MobileNav } from "../components/Header";
import { Footer } from "../components/Footer";
import { FloatingNyra } from "../components/NyraChat";

export const metadata: Metadata = {
  title: "NexLume — EXPLORE BEYOND LIMITS",
  description: "147 hand-picked websites in one place. Movies, AI tools, novels, manga, music and more. Made by AJ.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <LangProvider>
          <Header />
          <main className="mx-auto min-h-[60vh] w-full max-w-7xl px-4 pb-24 md:pb-8">{children}</main>
          <Footer />
          <MobileNav />
          <FloatingNyra />
        </LangProvider>
      </body>
    </html>
  );
}
