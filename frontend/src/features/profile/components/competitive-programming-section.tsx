"use client";

import { useState } from "react";
import { LeetCodeRankBadge } from "@/features/competitive-programming/components/leetcode-rank-badge";
import type { ProfileMetricView, PublicPlatformView } from "../view-model";
import { ProfilePlatformLogo } from "./profile-platform-logo";

const filters = [
  { label: "All platforms", value: "all" },
  { label: "Codeforces", value: "codeforces" },
  { label: "AtCoder", value: "atcoder" },
  { label: "LeetCode", value: "leetcode" },
];

function PlatformRecord({ platform }: { platform: PublicPlatformView }) {
  const entries: Array<{ label: string; value: string; color?: string }> = [
    { label: "Rank", value: platform.rank, color: platform.ratingColor },
    { label: "Solved", value: platform.solved },
    { label: "Contests", value: platform.contests },
    { label: "Last synced", value: platform.lastSyncedLabel },
  ];
  if (platform.slug !== "leetcode") {
    entries.unshift({ label: "Best rating", value: platform.maxRating, color: platform.maxRatingColor });
  }

  return (
    <li className="px-4 py-4 sm:px-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <ProfilePlatformLogo mark={platform.mark} slug={platform.slug} name={platform.name} size="sm" />
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-slate-950">{platform.name}</h3>
            <p className="mt-0.5 break-words font-mono text-xs text-slate-600">{platform.handle}</p>
          </div>
        </div>
        {platform.hasDetailedStats ? (
          <dl className="max-w-[42%] shrink-0 text-right">
            <dt className="text-xs text-slate-600">Current rating</dt>
            <dd className={`mt-0.5 break-words font-mono text-lg font-semibold leading-tight tabular-nums ${platform.ratingColor ?? "text-slate-950"}`}>
              {platform.rating}
            </dd>
            {platform.leetcodeRank ? <dd className="mt-1"><LeetCodeRankBadge rank={platform.leetcodeRank} /></dd> : null}
          </dl>
        ) : null}
      </div>
      {platform.hasDetailedStats ? (
        <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3 border-t border-slate-200 pt-3 text-xs @min-[20rem]:grid-cols-3 @min-[36rem]:grid-cols-5">
          {entries.map(({ label, value, color }) => (
            <div key={label} className="min-w-0">
              <dt className="text-slate-600">{label}</dt>
              <dd className={`mt-1 break-words font-semibold leading-5 tabular-nums ${color ? `capitalize ${color}` : "text-slate-900"}`}>{value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-3 text-sm text-slate-600">
          {platform.lastSyncedLabel === "Never" ? "This platform has not synced yet." : `Statistics unavailable. Last synced ${platform.lastSyncedLabel}.`}
        </p>
      )}
    </li>
  );
}

export function CompetitiveProgrammingSection({
  platforms,
  metrics,
}: {
  platforms: PublicPlatformView[];
  metrics: ProfileMetricView[];
}) {
  const [activeFilter, setActiveFilter] = useState("all");
  const visible = activeFilter === "all" ? platforms : platforms.filter((platform) => platform.slug === activeFilter);

  return (
    <section id="competitive" aria-labelledby="competitive-heading" className="@container min-w-0 scroll-mt-20">
      <h2 id="competitive-heading" className="font-display text-xl font-semibold tracking-[-0.02em] text-slate-950 sm:text-[1.375rem]">
        Competitive programming
      </h2>
      <div className="mt-3 overflow-hidden rounded-xl border border-card-rule bg-white">
        {platforms.length ? (
          <>
            <dl className="grid grid-cols-3 divide-x divide-card-rule bg-panel">
              {metrics.map((metric) => (
                <div key={metric.label} className="flex min-w-0 flex-col px-3 py-3 sm:px-5">
                  <dt className="text-xs leading-4 text-slate-600">{metric.label}</dt>
                  <dd className="mt-auto break-words pt-1.5 font-display text-2xl font-medium leading-tight tracking-[-0.03em] text-slate-950 sm:text-[2rem]">
                    {metric.value}
                  </dd>
                </div>
              ))}
            </dl>
            <div role="group" aria-label="Filter platform statistics" className="flex flex-wrap gap-1 border-y border-card-rule px-3 py-2 sm:px-4">
              {filters.map((filter) => (
                <button
                  key={filter.value}
                  type="button"
                  aria-pressed={activeFilter === filter.value}
                  onClick={() => setActiveFilter(filter.value)}
                  className="min-h-9 rounded-md px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-950 aria-pressed:bg-primary aria-pressed:text-white"
                >
                  {filter.label}
                </button>
              ))}
            </div>
            {visible.length ? (
              <ul className="divide-y divide-slate-200">
                {visible.map((platform) => <PlatformRecord key={platform.id} platform={platform} />)}
              </ul>
            ) : (
              <p role="status" className="px-4 py-5 text-sm text-slate-600 sm:px-5">No public account matches this filter.</p>
            )}
          </>
        ) : (
          <p className="px-4 py-5 text-sm text-slate-600 sm:px-5">No public competitive programming accounts yet.</p>
        )}
      </div>
    </section>
  );
}
