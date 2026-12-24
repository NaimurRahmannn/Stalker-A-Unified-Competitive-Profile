import type { PerformanceSummaryView } from "../view-model";

export function PerformanceSummary({ performance }: { performance: PerformanceSummaryView }) {
  return (
    <section aria-labelledby="profile-activity-heading" className="overflow-hidden rounded-xl border border-card-rule bg-white">
      <h2 id="profile-activity-heading" className="border-b border-card-rule bg-panel px-5 py-3.5 font-display text-lg font-semibold tracking-[-0.02em] text-slate-950">
        Profile activity
      </h2>
      <dl className="divide-y divide-slate-200 px-5 text-sm">
        <div className="flex items-baseline justify-between gap-3 py-3">
          <dt className="text-slate-600">Latest platform update</dt>
          <dd className="shrink-0 font-semibold tabular-nums text-slate-900">{performance.lastActive}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3 py-3">
          <dt className="text-slate-600">Tracking since</dt>
          <dd className="shrink-0 font-semibold tabular-nums text-slate-900">{performance.memberSince}</dd>
        </div>
      </dl>
    </section>
  );
}
