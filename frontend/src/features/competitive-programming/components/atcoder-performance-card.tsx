import { ratingColorClass } from "../rating-colors";
import type { AtCoderAnalyticsAccount, AtCoderStats } from "../types";
import { ProviderResults, resultNumber } from "./provider-results";

export function AtCoderPerformanceCard({ account, stats, onSync, isSyncing, cooldownSeconds }: {
  account: AtCoderAnalyticsAccount;
  stats: AtCoderStats | null;
  onSync: () => void;
  isSyncing: boolean;
  cooldownSeconds: number;
}) {
  const metrics = stats ? [
    {
      label: "Current rating",
      value: stats.current_rating === null ? "Unrated" : resultNumber.format(stats.current_rating),
      note: stats.current_rating === null ? undefined : stats.rating_color ?? undefined,
      textColor: ratingColorClass("atcoder", stats.current_rating, stats.rating_color),
    },
    {
      label: "Peak rating",
      value: stats.max_rating === null ? "Unrated" : resultNumber.format(stats.max_rating),
      textColor: ratingColorClass("atcoder", stats.max_rating),
    },
    { label: "Problems solved", value: `${resultNumber.format(stats.solved_count)}${stats.submission_stats_complete ? "" : "+"}` },
    { label: "Rated contests", value: resultNumber.format(stats.rated_contest_count) },
  ] : null;

  return (
    <ProviderResults
      platform="atcoder"
      account={account}
      metrics={metrics}
      initialCooldown={account.sync_cooldown_remaining_seconds}
      onSync={onSync}
      isSyncing={isSyncing}
      cooldownSeconds={cooldownSeconds}
    />
  );
}
