"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ProgressToast } from "./ProgressToast";

/** Main shell: the Freya chat page is full-screen like ChatGPT — no side
 *  padding, no bottom clearance (the bottom tab bar is hidden there and
 *  there is no site header, so the chat fills the whole page). Every
 *  other page keeps the standard padded shell. Bottom clearance on
 *  phones is 40px now, not 180px: the footer's own 180px bottom
 *  padding already clears the floating Freya button at page bottom,
 *  so main's 180px was a second, identical clearance that left a
 *  dead black band between content and footer on short pages (empty
 *  Bookmarks showed ~270px of nothing). Pages without a footer
 *  (/profile, /suggest) still clear the button because it hides
 *  while scrolling down and only returns on scroll up. */
export function MainShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isChat = pathname === "/freya" || pathname === "/nyra";
  return (
    <>
      <main className={isChat
        ? "mx-auto min-h-[60vh] w-full max-w-[1200px] px-0 pb-0"
        : "mx-auto min-h-[60vh] w-full max-w-[1200px] px-4 pb-10 md:pb-8"}>
        {children}
      </main>
      <ProgressToast />
    </>
  );
}
