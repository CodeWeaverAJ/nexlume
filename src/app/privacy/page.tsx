export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-6">
      <h1 className="text-3xl font-black text-[var(--text)]">Privacy</h1>
      <p className="text-[var(--muted)]">Last updated: December 2026.</p>
      <p className="text-[var(--muted)]">
        NexLume runs in local mode. Your bookmarks, recent searches, Ludo progress, chat history with
        NYRA, suggestions and (if you create one) your account are stored in your own browser&apos;s
        local storage on your device. Nothing is sent to a NexLume server, because there is no
        NexLume account server yet.
      </p>
      <p className="text-[var(--muted)]">
        When you talk to NYRA with the AI key enabled, your message is sent to the AI provider to
        generate a reply. When no key is set, NYRA answers from the on-device catalog only.
        Visiting a listed website takes you to that site, which has its own privacy policy.
      </p>
      <p className="text-[var(--muted)]">
        Clearing your browser data erases your NexLume bookmarks, history and local account.
        There is no way to recover them, and no one at NexLume can see them.
      </p>
    </div>
  );
}
