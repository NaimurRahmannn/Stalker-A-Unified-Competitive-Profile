import { ArrowRight } from "lucide-react";
import type { CTFYearlyRanking, PlatformAccount } from "@/features/platforms/types";
import { formatRelativeTime } from "@/lib/utils";
import { formatCTFPoints, formatCTFRank } from "../rankings";
import { CTFConnectState, CTFTeamIdentity } from "./ctf-team";

function SeasonStandings({ season }: { season: CTFYearlyRanking }) {
  const standings = [
    ["Global rank", formatCTFRank(season.global_rank)],
    ["Country rank", formatCTFRank(season.country_rank)],
    ["Rating points", formatCTFPoints(season.rating_points)],
    ["Organizer points", formatCTFPoints(season.organizer_points)],
  ];

  return (
    <section aria-labelledby="ctf-latest-standings" className="grid min-w-0 overflow-hidden rounded-xl border border-card-rule md:grid-cols-[minmax(12rem,0.35fr)_minmax(0,1fr)]">
      <div className="flex items-center justify-between gap-3 bg-(image:--primary-gradient) px-4 py-3 text-white sm:px-6 md:flex-col md:items-start md:justify-center md:gap-1 md:py-6">
        <h3 id="ctf-latest-standings" className="text-sm font-medium leading-5">Latest ranked season</h3>
        <p className="font-display text-3xl font-medium leading-tight tracking-[-0.03em] sm:text-[2.75rem]">{season.year}</p>
      </div>
      <dl className="grid min-w-0 grid-cols-2 gap-px bg-card-rule sm:grid-cols-4">
        {standings.map(([label, value]) => (
          <div key={label} className="flex min-w-0 flex-col-reverse justify-end gap-2 bg-panel px-3 py-4 sm:px-4 lg:px-5 lg:py-5">
            <dt className="text-xs font-medium leading-snug text-sidebar-muted sm:text-sm">{label}</dt>
            <dd className="font-display text-2xl font-medium leading-tight tracking-[-0.03em] [overflow-wrap:anywhere] lg:text-[2.125rem]">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function PreviousSeasons({ seasons }: { seasons: CTFYearlyRanking[] }) {
  return (
    <section aria-labelledby="ctf-previous-seasons" className="min-w-0">
      <h3 id="ctf-previous-seasons" className="mb-3 font-display text-xl font-semibold tracking-[-0.02em]">Previous seasons</h3>
      <div className="overflow-hidden rounded-xl border border-card-rule bg-white">
      <table className="w-full table-fixed text-left text-sm">
        <thead className="bg-panel-strong text-xs text-sidebar-muted">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium sm:px-6">Season</th>
            <th scope="col" className="px-4 py-3 font-medium sm:px-6">Global rank</th>
            <th scope="col" className="px-4 py-3 text-right font-medium sm:px-6">Rating points</th>
          </tr>
        </thead>
        <tbody>
          {seasons.map((season) => (
            <tr key={season.year} className="border-t border-sidebar-rule font-mono text-xs tabular-nums sm:text-sm">
              <th scope="row" className="px-4 py-4 font-semibold sm:px-6">{season.year}</th>
              <td className="px-4 py-4 [overflow-wrap:anywhere] sm:px-6">{formatCTFRank(season.global_rank)}</td>
              <td className="px-4 py-4 text-right [overflow-wrap:anywhere] sm:px-6">{formatCTFPoints(season.rating_points)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </section>
  );
}

export function CTFOverview({ account, onView }: { account: PlatformAccount | null; onView: () => void }) {
  if (!account) return <CTFConnectState />;

  const profile = account.ctf_team_profile;
  const [latest, ...previous] = [...(profile?.yearly_rankings ?? [])].sort((a, b) => b.year - a.year);

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-4">
        <CTFTeamIdentity account={account} />
        <button
          type="button"
          onClick={onView}
          className="ui-button ui-button-lg ui-button-primary"
        >
          View analytics
          <ArrowRight aria-hidden="true" className="size-3.5" />
        </button>
      </div>

      {latest ? <SeasonStandings season={latest} /> : (
        <section className="rounded-xl border border-card-rule bg-panel px-4 py-5 sm:px-5">
          <h3 className="text-sm font-semibold">{profile ? "No ranked seasons available" : "Awaiting first sync"}</h3>
          <p className="mt-1 text-sm leading-6 text-sidebar-muted">
            {profile ? "Season results will appear when CTFtime publishes rankings for this team." : "Sync your team in the CTFtime tab to load its standings."}
          </p>
        </section>
      )}

      {profile ? (
        <div className="min-w-0 space-y-8">
          {previous.length > 0 ? <PreviousSeasons seasons={previous.slice(0, 3)} /> : null}
          <section aria-labelledby="ctf-team-record" className="min-w-0">
            <h3 id="ctf-team-record" className="mb-3 font-display text-xl font-semibold tracking-[-0.02em]">Team record</h3>
            <dl className="divide-y divide-sidebar-rule rounded-xl border border-card-rule bg-white px-4 py-1 text-sm sm:px-6">
              <div className="flex items-baseline justify-between gap-3 py-3">
                <dt className="text-sidebar-muted">Ranked seasons</dt>
                <dd className="font-mono font-medium tabular-nums">{profile.yearly_rankings.length}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 py-3">
                <dt className="text-sidebar-muted">Last synced</dt>
                <dd className="text-right font-mono text-xs font-medium tabular-nums">
                  {account.last_synced_at ? <time dateTime={account.last_synced_at}>{formatRelativeTime(account.last_synced_at)}</time> : "Never"}
                </dd>
              </div>
            </dl>
          </section>
        </div>
      ) : null}
    </div>
  );
}
