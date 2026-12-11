import type { CodeforcesStats } from "@/features/platforms/types";
import { ratingColorClass } from "../rating-colors";
import type { CodeforcesAnalyticsAccount } from "../types";
import { ProviderResults, resultNumber } from "./provider-results";

export function CodeforcesPerformanceCard({ account, stats, onSync, isSyncing, cooldownSeconds }: {
  account: CodeforcesAnalyticsAccount;
  stats: CodeforcesStats | null;
  onSync: () => void;
  isSyncing: boolean;
  cooldownSeconds: number;
}) {
  const metrics = stats ? [
    {
      label: "Current rating",
      value: stats.rating === null ? "Unrated" : resultNumber.format(stats.rating),
      note: stats.rank ?? undefined,
      textColor: ratingColorClass("codeforces", stats.rating, stats.rank),
    },
    {
      label: "Peak rating",
      value: stats.max_rating === null ? "Unrated" : resultNumber.format(stats.max_rating),
      textColor: ratingColorClass("codeforces", stats.max_rating, stats.max_rank),
    },
    { label: "Problems solved", value: resultNumber.format(stats.solved_count) },
    { label: "Contests", value: resultNumber.format(stats.contest_count) },
  ] : null;
  const details = stats ? [
    { label: "Attempted problems", value: resultNumber.format(stats.attempted_count) },
    { label: "Accepted submissions", value: resultNumber.format(stats.accepted_submission_count) },
  ] : undefined;

  return (
    <ProviderResults
      platform="codeforces"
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
