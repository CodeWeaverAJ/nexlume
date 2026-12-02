import { USE_CASES, getUseCaseSites } from "../../lib/catalog";
import { SiteGrid } from "../../components/SiteCard";

export default function UseCasesPage() {
  return (
    <div className="space-y-12 pt-6">
      <div>
        <h1 className="text-3xl font-black text-[var(--text)]">Use Cases</h1>
        <p className="mt-2 max-w-2xl text-[var(--muted)]">
          Not sure where to start? Pick who you are — every list below is drawn only from the real NexLume catalog.
        </p>
      </div>
      {USE_CASES.map((uc) => {
        const sites = getUseCaseSites(uc.id, false);
        return (
          <section key={uc.id} id={uc.id}>
            <h2 className="mb-1 text-2xl font-bold text-[var(--text)]">{uc.title}</h2>
            <p className="mb-5 text-sm text-[var(--muted)]">{uc.blurb}</p>
            <SiteGrid sites={sites} />
          </section>
        );
      })}
    </div>
  );
}
