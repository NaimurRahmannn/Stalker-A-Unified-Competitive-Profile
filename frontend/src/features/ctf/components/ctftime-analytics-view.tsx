import { RefreshCw } from "lucide-react";
import type { CTFYearlyRanking, PlatformAccount } from "@/features/platforms/types";
import { formatRelativeTime } from "@/lib/utils";
import { formatCTFPoints, formatCTFRank } from "../rankings";
import { CTFConnectState, CTFTeamIdentity } from "./ctf-team";

type SyncAction = {
  onSync: () => void;
  isSyncing: boolean;
  cooldownSeconds: number;
};

const syncButtonClass = "inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-card-rule px-3 text-xs font-semibold text-sidebar-ink hover:border-primary hover:bg-panel disabled:hover:border-card-rule disabled:hover:bg-transparent";
const axisNumber = new Intl.NumberFormat("en", { maximumFractionDigits: 1, useGrouping: false });

function TeamSyncHeader({ account, onSync, isSyncing, cooldownSeconds }: SyncAction & { account: PlatformAccount }) {
  const profile = account.ctf_team_profile;
  const unavailable = !account.can_sync && account.sync_cooldown_seconds === 0;
  const disabled = isSyncing || cooldownSeconds > 0 || unavailable;
  const syncLabel = isSyncing
    ? "Syncing CTFtime..."
    : cooldownSeconds > 0
      ? `Sync available in ${cooldownSeconds}s`
      : unavailable
        ? "Sync unavailable"
        : profile
          ? "Sync now"
          : "Run first sync";

  return (
    <section aria-label="Team account" className="border-b border-sidebar-rule pb-5">
      <div className="flex flex-wrap items-start justify-between gap-x-5 gap-y-3">
        <CTFTeamIdentity account={account} />
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={onSync} disabled={disabled} className={syncButtonClass}>
            <RefreshCw aria-hidden="true" className={`size-3.5 ${isSyncing ? "animate-spin" : ""}`} />
            {syncLabel}
          </button>
          <span className="text-xs text-sidebar-muted">
            {account.last_synced_at ? (
              <>Synced <time dateTime={account.last_synced_at}>{formatRelativeTime(account.last_synced_at)}</time></>
            ) : "Never synced"}
          </span>
        </div>
      </div>
      <p className="mt-3 text-xs text-sidebar-muted">{account.handle_validated ? "Team found" : "Team not validated"}</p>
      {!profile ? (
        <p className="mt-4 rounded-xl border border-card-rule bg-panel px-4 py-3 text-sm text-sidebar-muted">
          {unavailable
            ? "Team results will appear after a successful sync."
            : "Run the first sync to load this team’s profile and yearly rankings."}
        </p>
      ) : null}
    </section>
  );
}

function YearlyRatingChart({ rankings }: { rankings: CTFYearlyRanking[] }) {
  const history = [...rankings].reverse();
  const firstYear = history[0].year;
  const lastYear = history[history.length - 1].year;
  const yearSpan = lastYear - firstYear;
  const yearLabels = new Set([firstYear, firstYear + Math.floor(yearSpan / 2), lastYear]);

  const width = 520;
  const height = 205;
  const left = 68;
  const right = 16;
  const top = 16;
  const bottom = 32;
  const baseline = height - bottom;
  const ratings = history.map(({ rating_points }) => rating_points);
  const rawMin = Math.min(...ratings);
  const rawMax = Math.max(...ratings);
  const padding = Math.max(10, rawMax - rawMin) * 0.15;
  const unit = 10 ** Math.floor(Math.log10(padding));
  const floor = Math.floor((rawMin - padding) / unit) * unit;
  const min = rawMin < 0 ? floor : Math.max(0, floor);
  const max = Math.ceil((rawMax + padding) / unit) * unit;
  const xFor = (year: number) => yearSpan === 0 ? (left + width - right) / 2 : left + ((year - firstYear) / yearSpan) * (width - left - right);
  const yFor = (rating: number) => top + ((max - rating) / (max - min)) * (baseline - top);
  const line = history.map(({ year, rating_points }) => `${xFor(year)},${yFor(rating_points)}`).join(" ");
  const axisValues = Array.from({ length: 4 }, (_, index) => max - ((max - min) / 3) * index);

  return (
    <section aria-labelledby="ctftime-rating-history" className="min-w-0">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 id="ctftime-rating-history" className="font-display text-xl font-semibold tracking-[-0.02em]">Rating history</h2>
        <span className="font-mono text-[11px] tabular-nums text-sidebar-muted">
          {history.length} ranked {history.length === 1 ? "year" : "years"}
        </span>
      </div>
      <div className="rounded-xl border border-card-rule bg-panel px-1 sm:px-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`CTFtime rating points across ${history.length} ranked ${history.length === 1 ? "year" : "years"}`}
          className="block h-auto w-full"
        >
          {axisValues.map((value) => {
            const y = yFor(value);
            return (
              <g key={value}>
                <line x1={left} x2={width - right} y1={y} y2={y} className="stroke-sidebar-rule" vectorEffect="non-scaling-stroke" />
                <text x={left - 8} y={y + 5} textAnchor="end" className="fill-sidebar-muted font-mono text-[16px] sm:text-[13px]">{axisNumber.format(value)}</text>
              </g>
            );
          })}
          {yearSpan > 0 ? (
            <>
              <polygon points={`${xFor(firstYear)},${baseline} ${line} ${xFor(lastYear)},${baseline}`} fill="#e9dfff" />
              <polyline points={line} fill="none" stroke="#6519ed" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            </>
          ) : null}
          {history.map(({ year, rating_points }) => (
            <circle
              key={year}
              cx={xFor(year)}
              cy={yFor(rating_points)}
              r={year === lastYear ? 5.5 : 4}
              fill={year === lastYear ? "#6519ed" : "#ffffff"}
              stroke="#6519ed"
              strokeWidth="1.5"
              vectorEffect="non-scaling-stroke"
            >
              <title>{`${year}, ${formatCTFPoints(rating_points)} rating points`}</title>
            </circle>
          ))}
          {[...yearLabels].map((year) => (
            <text
              key={year}
              x={xFor(year)}
              y={height - 10}
              textAnchor={yearSpan === 0 ? "middle" : year === firstYear ? "start" : year === lastYear ? "end" : "middle"}
              className="fill-sidebar-muted font-mono text-[16px] sm:text-[13px]"
            >
              {year}
            </text>
          ))}
        </svg>
      </div>
    </section>
  );
}

function SyncSummary({ account }: { account: PlatformAccount }) {
  const state = account.ctftime_sync_state;
  const status = state ? {
    pending: "Pending",
    running: "Running",
    success: "Completed",
    failed: "Failed",
  }[state.status] : "Never synced";
  const times = [
    { label: "Last attempt", value: state?.last_attempted_at, empty: "Never" },
    { label: "Last success", value: state?.last_successful_at, empty: "Never" },
    { label: "CTFtime data updated", value: account.ctf_team_profile?.data_updated_at, empty: "Unavailable" },
  ];

  return (
    <section aria-labelledby="ctftime-sync-history">
      <h2 id="ctftime-sync-history" className="mb-3 font-display text-xl font-semibold tracking-[-0.02em]">Sync history</h2>
      <dl className="divide-y divide-sidebar-rule overflow-hidden rounded-xl border border-card-rule px-4">
        <div className="flex justify-between gap-3 py-2.5 text-sm">
          <dt className="text-sidebar-muted">Sync status</dt>
          <dd className={`text-right font-medium ${state?.status === "failed" ? "text-rose-800" : ""}`}>{status}</dd>
        </div>
        {times.map(({ label, value, empty }) => (
          <div key={label} className="flex justify-between gap-3 py-2.5 text-sm">
            <dt className="text-sidebar-muted">{label}</dt>
            <dd className="text-right">
              {value ? <time dateTime={value}>{formatRelativeTime(value)}</time> : empty}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const columns = ["Year", "Global rank", "Country rank", "Rating points", "Organizer points"];

function YearlyRankingsTable({ rankings }: { rankings: CTFYearlyRanking[] }) {
  return (
    <section aria-labelledby="ctftime-yearly-rankings">
      <h2 id="ctftime-yearly-rankings" className="mb-3 font-display text-xl font-semibold tracking-[-0.02em]">Yearly rankings</h2>
      <div className="overflow-hidden rounded-xl border border-card-rule bg-white">
      <table aria-labelledby="ctftime-yearly-rankings" className="w-full table-fixed text-left text-xs sm:text-sm">
        <colgroup>
          <col className="w-[15%]" />
          <col className="w-[19%]" />
          <col className="w-[20%]" />
          <col className="w-[22%]" />
          <col className="w-[24%]" />
        </colgroup>
        <thead className="bg-panel-strong text-sidebar-muted">
          <tr>
            {columns.map((label, index) => (
              <th key={label} scope="col" className={`px-1.5 py-2 font-medium sm:px-3 ${index ? "text-right" : ""}`}>{label}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-sidebar-rule border-t border-sidebar-rule font-mono tabular-nums">
          {rankings.map((ranking) => (
            <tr key={ranking.year}>
              <th scope="row" className="px-1.5 py-3 font-semibold sm:px-3">{ranking.year}</th>
              {[
                formatCTFRank(ranking.global_rank),
                formatCTFRank(ranking.country_rank),
                formatCTFPoints(ranking.rating_points),
                formatCTFPoints(ranking.organizer_points),
              ].map((value, index) => (
                <td key={columns[index + 1]} className="px-1.5 py-3 text-right [overflow-wrap:anywhere] sm:px-3">{value}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </section>
  );
}

export function CTFtimeAnalyticsView({ account, onSync, isSyncing, cooldownSeconds }: SyncAction & { account: PlatformAccount | null }) {
  if (!account) return <CTFConnectState />;

  const profile = account.ctf_team_profile;
  const rankings = [...(profile?.yearly_rankings ?? [])].sort((a, b) => b.year - a.year);

  return (
    <div className="space-y-7">
      <TeamSyncHeader account={account} onSync={onSync} isSyncing={isSyncing} cooldownSeconds={cooldownSeconds} />
      <div className="grid min-w-0 gap-7 md:grid-cols-[minmax(0,1fr)_minmax(13rem,0.45fr)]">
        {rankings.length > 0 ? <YearlyRatingChart rankings={rankings} /> : null}
        {profile && rankings.length === 0 ? (
          <section aria-labelledby="ctftime-yearly-rankings">
            <h2 id="ctftime-yearly-rankings" className="mb-3 font-display text-xl font-semibold tracking-[-0.02em]">Yearly rankings</h2>
            <p className="rounded-xl border border-card-rule bg-panel px-4 py-4 text-sm text-sidebar-muted">No yearly rankings published for this team.</p>
          </section>
        ) : null}
        <SyncSummary account={account} />
      </div>
      {rankings.length ? <YearlyRankingsTable rankings={rankings} /> : null}
    </div>
  );
}
