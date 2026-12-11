import type { AtCoderAnalyticsResponse } from "../types";
import { atcoderActivity, atcoderRatingPoints } from "../adapters";
import { AtCoderPerformanceCard } from "./atcoder-performance-card";
import { AtCoderSyncHealth } from "./atcoder-sync-health";
import { CompetitiveActivityList } from "./competitive-activity-list";
import { ConnectProvider, ProviderFacts, resultNumber } from "./provider-results";
import { RatingProgressChart } from "./rating-progress-chart";

export function AtCoderAnalyticsView({ analytics, onSync, isSyncing, cooldownSeconds }: {
  analytics: AtCoderAnalyticsResponse;
  onSync: () => void;
  isSyncing: boolean;
  cooldownSeconds: number;
}) {
  if (!analytics.account) {
    return <ConnectProvider platform="atcoder" description="Add your AtCoder handle, then sync your Algorithm ratings and submissions." />;
  }

  const { stats } = analytics;
  const incompleteSuffix = stats?.submission_stats_complete ? "" : "+";
  const indexing = [
    { label: "Indexed submissions", value: stats ? resultNumber.format(stats.indexed_submission_count) : "—" },
    { label: "Attempted problems", value: stats ? `${resultNumber.format(stats.attempted_count)}${incompleteSuffix}` : "—" },
    { label: "Accepted submissions", value: stats ? `${resultNumber.format(stats.accepted_submission_count)}${incompleteSuffix}` : "—" },
    { label: "Historical coverage", value: stats ? (stats.submission_stats_complete ? "Complete" : "In progress") : "Not synced" },
  ];

  return (
    <div className="space-y-7">
      <AtCoderPerformanceCard account={analytics.account} stats={stats} onSync={onSync} isSyncing={isSyncing} cooldownSeconds={cooldownSeconds} />
      <AtCoderSyncHealth sync={analytics.sync} />
      <div className="grid min-w-0 items-start gap-7 xl:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="min-w-0 space-y-7">
          <RatingProgressChart points={atcoderRatingPoints(analytics)} platformName="AtCoder" />
          <CompetitiveActivityList activity={atcoderActivity(analytics)} />
        </div>
        <section>
          <h2 className="mb-3 text-base font-semibold">Submission indexing</h2>
          <ProviderFacts items={indexing} />
        </section>
      </div>
    </div>
  );
}
