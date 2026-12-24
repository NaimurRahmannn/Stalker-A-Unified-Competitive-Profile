import type { LeetCodeStats } from "../types";
import { ProviderFacts, resultNumber } from "./provider-results";

export function LeetCodeDifficultyBreakdown({ stats }: { stats: LeetCodeStats | null }) {
  if (!stats) {
    return (
      <section>
        <h2 className="mb-3 text-base font-semibold">Solved by difficulty</h2>
        <p className="rounded-xl border border-card-rule px-4 py-3 text-sm text-sidebar-muted">Sync LeetCode to see your problem breakdown.</p>
      </section>
    );
  }

  const counts = [
    { label: "Easy", count: stats.solved_easy },
    { label: "Medium", count: stats.solved_medium },
    { label: "Hard", count: stats.solved_hard },
  ];
  const standings = [];
  if (stats.contest_global_ranking !== null) {
    standings.push({ label: "Global ranking", value: `#${resultNumber.format(stats.contest_global_ranking)}` });
  }
  if (stats.contest_top_percentage !== null) {
    standings.push({ label: "Top percentage", value: `${stats.contest_top_percentage.toFixed(1)}%` });
  }
  if (stats.contest_total_participants !== null) {
    standings.push({ label: "Total participants", value: resultNumber.format(stats.contest_total_participants) });
  }

  return (
    <div className="min-w-0 space-y-6">
      <section>
        <h2 className="mb-3 text-base font-semibold">Solved by difficulty</h2>
        <dl className="divide-y divide-sidebar-rule overflow-hidden rounded-xl border border-card-rule px-4">
          {counts.map(({ label, count }) => (
            <div key={label} className="grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-3 py-2.5 text-xs">
              <dt className="text-sidebar-muted">{label}</dt>
              <dd className="grid grid-cols-[minmax(0,1fr)_3rem] items-center gap-3">
                <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-panel-strong">
                  <div className="h-full rounded-full bg-primary" style={{ width: stats.solved_total > 0 ? `${(count / stats.solved_total) * 100}%` : 0 }} />
                </div>
                <span className="text-right font-mono font-semibold tabular-nums">{resultNumber.format(count)}</span>
              </dd>
            </div>
          ))}
        </dl>
        {!stats.problem_stats_complete ? (
          <p className="mt-3 text-xs leading-5 text-sidebar-muted">Problem statistics may be incomplete.</p>
        ) : null}
      </section>
      {standings.length > 0 ? (
        <section>
          <h2 className="mb-3 text-base font-semibold">Contest standing</h2>
          <ProviderFacts items={standings} />
        </section>
      ) : null}
    </div>
  );
}
