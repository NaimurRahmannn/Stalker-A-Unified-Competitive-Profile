import type { LeetCodeAnalyticsResponse } from "../types";
import { leetcodeRatingPoints } from "../adapters";
import { LeetCodePerformanceCard } from "./leetcode-performance-card";
import { LeetCodeSyncHealth } from "./leetcode-sync-health";
import { LeetCodeDifficultyBreakdown } from "./leetcode-difficulty-breakdown";
import { ConnectProvider } from "./provider-results";
import { RatingProgressChart } from "./rating-progress-chart";

export function LeetCodeAnalyticsView({ analytics, onSync, isSyncing, cooldownSeconds }: {
  analytics: LeetCodeAnalyticsResponse;
  onSync: () => void;
  isSyncing: boolean;
  cooldownSeconds: number;
}) {
  if (!analytics.account) {
    return <ConnectProvider platform="leetcode" description="Add your LeetCode username, then sync your problem statistics and contest history." />;
  }

  return (
    <div className="space-y-7">
      <LeetCodePerformanceCard account={analytics.account} stats={analytics.stats} onSync={onSync} isSyncing={isSyncing} cooldownSeconds={cooldownSeconds} />
      <LeetCodeSyncHealth sync={analytics.sync} />
      <div className="grid min-w-0 items-start gap-7 xl:grid-cols-[minmax(0,1fr)_17rem]">
        <RatingProgressChart points={leetcodeRatingPoints(analytics)} platformName="LeetCode" />
        <LeetCodeDifficultyBreakdown stats={analytics.stats} />
      </div>
    </div>
  );
}
