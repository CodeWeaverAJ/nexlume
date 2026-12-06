import { InfoPage } from "../../components/InfoPage";

export default function PrivacyPage() {
  return (
    <InfoPage title="Privacy Policy">
      <p>
        Browsing NexLume needs no sign-in. Accounts are optional and exist for one job: saving your bookmarks to
        you. If you create one, NexLume stores your email, a display name, and your password only as a salted hash
        — never the plain password — plus the sites you bookmark under your account.
      </p>
      <p>
        Bookmarks you star while signed out are guest bookmarks; when you sign in or create an account they are
        copied into your personal bookmarks, so nothing you saved is lost. Your Freya conversation is also kept in
        NexLume&apos;s own database so it is still there when you come back. Your 18+ confirmation and recent
        searches are remembered only on your own device.
      </p>
      <p>
        When you open a site from NexLume you leave for that site, and its own privacy policy applies from there.
        NexLume does not control those websites.
      </p>
    </InfoPage>
  );
}
