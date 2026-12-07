"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ProgressToast } from "./ProgressToast";

/** Main shell: the Freya chat page is full-screen like ChatGPT — no side
 *  padding, no bottom clearance (the bottom tab bar is hidden there and
 *  there is no site header, so the chat fills the whole page). Every
 *  other page keeps the standard padded shell with 180px of bottom
 *  clearance on phones so the floating Freya button never covers
 *  content. */
export function MainShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isChat = pathname === "/freya" || pathname === "/nyra";
  return (
    <>
      <main className={isChat
        ? "mx-auto min-h-[60vh] w-full max-w-[1200px] px-0 pb-0"
        : "mx-auto min-h-[60vh] w-full max-w-[1200px] px-4 pb-[180px] md:pb-8"}>
        {children}
      </main>
      <ProgressToast />
    </>
  );
}
