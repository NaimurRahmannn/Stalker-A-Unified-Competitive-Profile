import { publicCertificatePath } from "../api";
import { contestDomains, domainOrder } from "../domains";
import type { PublicContestEntry } from "../types";
import { ContestProof, ContestSummary } from "./contest-summary";

export function PublicContestsSection({ username, contests }: { username: string; contests: PublicContestEntry[] }) {
  if (!contests.length) return null;

  return (
    <section id="contests" aria-labelledby="contests-heading" className="min-w-0 scroll-mt-20">
      <h2 id="contests-heading" className="font-display text-xl font-semibold tracking-[-0.02em] text-slate-950 sm:text-[1.375rem]">Contests</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">Added by {username}. Open the proof to check each result.</p>
      <div className="mt-3 space-y-5">
        {domainOrder.map((domain) => {
          const entries = contests.filter((entry) => entry.domain === domain);
          if (!entries.length) return null;
          return (
            <div key={domain} className="overflow-hidden rounded-xl border border-card-rule bg-white">
              <h3 className="border-b border-card-rule bg-panel px-4 py-3 text-sm font-semibold text-slate-950 sm:px-5">{contestDomains[domain].label}</h3>
              <ul className="divide-y divide-card-rule">
                {entries.map((entry) => (
                  <li key={entry.id} className="px-4 py-5 sm:px-5">
                    <div className="flex items-start justify-between gap-3">
                      <ContestSummary entry={entry} headingLevel="h4" />
                      <span className="ui-badge ui-badge-neutral shrink-0">Proof provided</span>
                    </div>
                    <div className="mt-2"><ContestProof entry={entry} certificatePath={publicCertificatePath(username, entry.id)} /></div>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}
