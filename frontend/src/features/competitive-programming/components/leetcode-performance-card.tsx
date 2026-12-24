import { formatRelativeTime } from "@/lib/utils";
import type { LeetCodeAnalyticsAccount, LeetCodeStats } from "../types";
import { leetcodeRank } from "../leetcode-rank";
import { LeetCodeRankBadge } from "./leetcode-rank-badge";
import { ProviderResults, resultNumber } from "./provider-results";

export function LeetCodePerformanceCard({ account, stats, onSync, isSyncing, cooldownSeconds }: {
  account: LeetCodeAnalyticsAccount;
  stats: LeetCodeStats | null;
  onSync: () => void;
  isSyncing: boolean;
  cooldownSeconds: number;
}) {
  const rank = leetcodeRank(stats?.contest_top_percentage);
  const metrics = stats ? [
    { label: "Contest rating", value: stats.current_contest_rating === null ? "Unrated" : resultNumber.format(Math.round(stats.current_contest_rating)), badge: rank ? <LeetCodeRankBadge rank={rank} /> : undefined },
    { label: "Problems solved", value: `${resultNumber.format(stats.solved_total)}${stats.problem_stats_complete ? "" : "+"}` },
    { label: "Contests attended", value: resultNumber.format(stats.attended_contest_count) },
    { label: "Global problem rank", value: stats.global_problem_ranking === null ? "—" : `#${resultNumber.format(stats.global_problem_ranking)}` },
  ] : null;
  const details = stats?.data_updated_at ? [{ label: "Data updated", value: formatRelativeTime(stats.data_updated_at) }] : undefined;

  return (
    <ProviderResults
      platform="leetcode"
      account={account}
      metrics={metrics}
      details={details}
      initialCooldown={account.sync_cooldown_seconds}
      onSync={onSync}
      isSyncing={isSyncing}
      cooldownSeconds={cooldownSeconds}
    />
  );
}
