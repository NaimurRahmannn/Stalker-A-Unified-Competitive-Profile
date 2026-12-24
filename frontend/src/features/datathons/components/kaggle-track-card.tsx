import { formatNumber, formatPoints, formatRank, formatTier, formatTimestamp } from "../formatters";
import type { KaggleManualTrackStatistics, KaggleTrack, KaggleTrackStatistics } from "../types";
import { kaggleTierColorClass } from "../tier-colors";
import { KaggleTierIcon } from "./kaggle-tier-icon";

const trackLabels: Record<KaggleTrack, string> = {
  competitions: "Competitions", code: "Code", datasets: "Datasets",
};
export function KaggleTrackCard({ track, statistics, collected, manual }: {
  track: KaggleTrack; statistics: KaggleTrackStatistics | KaggleManualTrackStatistics; collected: boolean;
  manual?: boolean;
}) {
  const medals = [
    { label: "Gold", value: statistics.gold_medals, color: "bg-amber-500" },
    { label: "Silver", value: statistics.silver_medals, color: "bg-slate-400" },
    { label: "Bronze", value: statistics.bronze_medals, color: "bg-[#a2603c]" },
  ];
  const rank = collected ? formatRank(statistics.global_rank, statistics.rank_status, true) : "Not entered";
  const hasRank = collected && statistics.rank_status === "ranked" && statistics.global_rank !== null;
  const timestamp = "updated_at" in statistics ? statistics.updated_at : statistics.data_collected_at;
  const source = manual ? "Self reported · unverified" : collected ? "Collected" : null;

  return (
    <article className="min-w-0 px-3 py-4 sm:px-4 sm:py-5">
      <header className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="text-base font-semibold tracking-tight">{trackLabels[track]}</h3>
        {source && <p className="text-xs leading-5 text-sidebar-muted">{source}</p>}
      </header>

      <div className="mt-3 grid min-w-0 gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(8rem,0.4fr)] sm:gap-5">
        <dl className="grid min-w-0 grid-cols-2 items-start gap-x-4 gap-y-3 text-sm lg:grid-cols-4">
          <div className="min-w-0">
            <dt className="text-xs leading-4 text-sidebar-muted">Current global rank</dt>
            <dd className={`mt-1 font-semibold [overflow-wrap:anywhere] ${hasRank ? "font-mono text-base tabular-nums" : "text-sm"}`}>{rank}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs leading-4 text-sidebar-muted">Highest rank</dt>
            <dd className="mt-1 font-medium [overflow-wrap:anywhere]">
              {statistics.highest_rank === null ? "Not available" : <span className="font-mono tabular-nums">#{formatNumber(statistics.highest_rank)}</span>}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs leading-4 text-sidebar-muted">Tier</dt>
            <dd className="mt-1 flex min-w-0 items-center gap-1.5 font-medium">
              <KaggleTierIcon tier={statistics.tier} className="size-5 shrink-0" />
              <span className={`min-w-0 [overflow-wrap:anywhere] ${kaggleTierColorClass(statistics.tier) ?? ""}`}>{formatTier(statistics.tier)}</span>
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs leading-4 text-sidebar-muted">Ranking points</dt>
            <dd className="mt-1 font-medium [overflow-wrap:anywhere]">
              {statistics.points === null ? formatPoints(null) : <span className="font-mono tabular-nums">{formatPoints(statistics.points)}</span>}
            </dd>
          </div>
        </dl>
        <div className="border-t border-sidebar-rule pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
          <p className="text-xs leading-4 text-sidebar-muted">Medals in this track</p>
          <div className="mt-1.5 grid grid-cols-3 gap-2">
            {medals.map(({ label, value, color }) => (
              <div key={label} className="flex min-w-0 flex-col-reverse gap-0.5">
                <p className="flex items-center gap-1 text-[11px] text-sidebar-muted">
                  <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${color}`} />{label}
                </p>
                <p className="font-mono text-sm font-semibold tabular-nums [overflow-wrap:anywhere]">{value === null ? "—" : formatNumber(value)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {(manual || collected) && (
        <p className="mt-3 text-xs leading-5 text-sidebar-muted">
          {manual ? "Last updated" : "Last collected"} {timestamp ? <time dateTime={timestamp}>{formatTimestamp(timestamp)}</time> : "· Not collected"}
        </p>
      )}
    </article>
  );
}

export { trackLabels };
