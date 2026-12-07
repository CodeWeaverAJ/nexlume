"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ProgressToast } from "./ProgressToast";

/** Main shell: the Freya chat page is full-screen like ChatGPT — no side
 *  padding, no bottom clearance (the bottom tab bar is hidden there and
 *  there is no site header, so the chat fills the whole page). Every
 *  other page keeps the standard padded shell. Bottom clearance on
 *  phones is 40px on pages WITH a footer: the footer's own 180px bottom
 *  padding already clears the floating Freya button at page bottom, so
 *  main's 180px was a second, identical clearance that left a dead black
 *  band between content and footer on short pages (empty Bookmarks
 *  showed ~270px of nothing). Pages WITHOUT a footer (/profile, /suggest)
 *  keep the full 180px on main itself — see MainShell below. */
export function MainShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isChat = pathname === "/freya" || pathname === "/nyra";
  // /profile and /suggest have no footer (Footer returns null there), so
  // main itself must carry the 180px phone clearance the footer provides
  // everywhere else — otherwise the floating Freya button sits on the
  // last card's text at rest (AJ's /profile screenshot: it covered the
  // "Whole Catalog" card's "+99 more" line). Desktop keeps the footer's
  // own 32px (md:pb-8), same as footer pages.
  const noFooter = pathname === "/profile" || pathname === "/suggest";
  return (
    <>
      <main className={isChat
        ? "mx-auto min-h-[60vh] w-full max-w-[1200px] px-0 pb-0"
        : `mx-auto min-h-[60vh] w-full max-w-[1200px] px-4 ${noFooter ? "pb-[180px] md:pb-8" : "pb-10 md:pb-8"}`}>
        {children}
      </main>
      <ProgressToast />
    </>
  );
}
