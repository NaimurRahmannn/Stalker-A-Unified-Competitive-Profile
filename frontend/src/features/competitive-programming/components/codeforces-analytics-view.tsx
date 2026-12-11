import type { CodeforcesAnalyticsResponse } from "../types";
import { codeforcesActivity, codeforcesRatingPoints } from "../adapters";
import { CodeforcesGrowthSummary } from "./codeforces-growth-summary";
import { CodeforcesPerformanceCard } from "./codeforces-performance-card";
import { CompetitiveActivityList } from "./competitive-activity-list";
import { ConnectProvider } from "./provider-results";
import { RatingProgressChart } from "./rating-progress-chart";

export function CodeforcesAnalyticsView({ analytics, onSync, isSyncing, cooldownSeconds }: {
  analytics: CodeforcesAnalyticsResponse;
  onSync: () => void;
  isSyncing: boolean;
  cooldownSeconds: number;
}) {
  if (!analytics.account) {
    return <ConnectProvider platform="codeforces" description="Add your handle, then sync your rating history and submissions." />;
  }

  return (
    <div className="space-y-7">
      <CodeforcesPerformanceCard account={analytics.account} stats={analytics.stats} onSync={onSync} isSyncing={isSyncing} cooldownSeconds={cooldownSeconds} />
      <div className="grid min-w-0 items-start gap-7 xl:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="min-w-0 space-y-7">
          <RatingProgressChart points={codeforcesRatingPoints(analytics)} platformName="Codeforces" />
          <CompetitiveActivityList activity={codeforcesActivity(analytics)} />
        </div>
        <CodeforcesGrowthSummary snapshots={analytics.snapshots} historyCount={analytics.rating_history.length} />
      </div>
    </div>
  );
}
