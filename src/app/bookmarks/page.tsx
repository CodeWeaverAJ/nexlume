"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useLang } from "../../components/LangProvider";
import { SiteGrid, type SiteLite } from "../../components/SiteCard";
import { getBookmarks, isAdultUnlocked } from "../../lib/store";
import { currentSession } from "../../lib/auth";

export default function BookmarksPage() {
  const { t } = useLang();
  const [sites, setSites] = useState<SiteLite[] | null>(() =>
    typeof window === "undefined" ? null : (getBookmarks().length === 0 ? [] : null));
  const [signedIn] = useState(() => (typeof window === "undefined" ? false : Boolean(currentSession())));
  useEffect(() => {
    const slugs = getBookmarks();
    if (slugs.length === 0) return; // sites already [] from the lazy init
    fetch(`/api/catalog?slugs=${encodeURIComponent(slugs.join(","))}&adultUnlocked=${isAdultUnlocked() ? 1 : 0}`)
      .then((r) => r.json())
      .then((d) => setSites(d.sites ?? []))
      .catch(() => setSites([]));
  }, []);
  return (
    <div className="space-y-6 pt-6">
      <h1 className="text-3xl font-black text-[var(--text)]">{t("bookmarks")}</h1>
      <p className="text-sm text-[var(--muted)]">
        {signedIn
          ? "Your personal bookmarks, saved to your account on this device."
          : "Your bookmarks are saved on this device as a guest. Sign in to keep them under your account — guest bookmarks merge into your account when you log in."}
      </p>
      {sites === null && <p className="text-sm text-[var(--muted)]">Loading…</p>}
      {sites && sites.length === 0 && (
        <div className="card p-8 text-center">
          <p className="text-[var(--muted)]">No bookmarks yet. Tap the star on any site to save it here.</p>
          <Link href="/" className="btn-primary mt-4 inline-flex px-4 py-2 text-sm">Browse sites</Link>
        </div>
      )}
      {sites && sites.length > 0 && <SiteGrid sites={sites} />}
    </div>
  );
}
