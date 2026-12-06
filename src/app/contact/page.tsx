import Link from "next/link";
import { InfoPage } from "../../components/InfoPage";

export default function ContactPage() {
  return (
    <InfoPage title="Contact">
      <p>
        NexLume has no public inbox. To suggest a website, report a broken link, or send any idea, use the{" "}
        <Link href="/suggest" className="font-semibold text-[var(--accent)] hover:underline">Suggest a Website</Link>{" "}
        form — every suggestion is saved and checked by hand.
      </p>
      <p>For everything else, ask Freya.</p>
    </InfoPage>
  );
}
