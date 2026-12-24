import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { overviewActivity } from "../adapters";
import { competitivePlatforms, type CompetitivePlatform } from "../platforms";
import { leetcodeRank } from "../leetcode-rank";
import { ratingColorClass } from "../rating-colors";
import { LeetCodeRankBadge } from "./leetcode-rank-badge";
import type { CompetitiveOverviewResponse, CompetitivePlatformSummary } from "../types";
import { CompetitiveActivityList } from "./competitive-activity-list";

const number = new Intl.NumberFormat("en");
const rowColumns = "md:grid-cols-[minmax(0,1.15fr)_minmax(0,1.6fr)_4.5rem]";
const metricColumns = "grid-cols-[minmax(0,1.1fr)_minmax(0,0.85fr)_minmax(0,0.85fr)]";

function countLabel(value: number | null, complete = true) {
  return value === null ? "—" : `${number.format(value)}${complete ? "" : "+"}`;
}

function OverviewTotals({ overview }: { overview: CompetitiveOverviewResponse }) {
  const { summary, platforms } = overview;
  if (!summary.active_platforms) return null;

  const totals = [
    {
      label: "Problems solved",
      value: countLabel(platforms.some(({ solved_count }) => solved_count !== null) ? summary.solved_count : null, summary.solved_count_complete),
    },
    {
      label: "Contest participations",
      value: countLabel(platforms.some(({ contest_count }) => contest_count !== null) ? summary.contest_count : null, summary.contest_count_complete),
    },
    {
      label: "Accepted submissions",
      value: countLabel(platforms.some(({ accepted_submission_count }) => accepted_submission_count !== null) ? summary.accepted_submission_count : null, summary.accepted_submission_count_complete),
    },
    { label: "Linked platforms", value: countLabel(summary.active_platforms) },
  ];

  return (
    <section aria-label="Overall results" className="mb-8 sm:mb-10">
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-card-rule bg-card-rule sm:grid-cols-4">
        {totals.map(({ label, value }) => (
          <div key={label} className="flex min-w-0 flex-col-reverse justify-end gap-2 bg-panel px-3 py-4 sm:px-5 sm:py-5">
            <dt className="text-xs font-medium leading-snug text-sidebar-muted sm:text-sm">{label}</dt>
            <dd className="font-display text-2xl font-medium leading-tight tracking-[-0.03em] lg:text-[2.125rem]">{value}</dd>
          </div>
        ))}
      </dl>
      {totals.some(({ value }) => value.endsWith("+")) ? (
        <p className="mt-2 text-xs leading-5 text-sidebar-muted">A plus marks a total based on partial platform data.</p>
      ) : null}
    </section>
  );
}

function PlatformResult({ platform, onView }: { platform: CompetitivePlatformSummary; onView: () => void }) {
  const { name, logo } = competitivePlatforms[platform.platform];
  const awaitingSync = platform.connected && platform.rating === null && platform.solved_count === null && platform.contest_count === null;
  const status = platform.connected ? awaitingSync ? "Awaiting sync" : null : "Not linked";
  const rating = platform.rating === null ? status ? "—" : "Unrated" : number.format(platform.rating);
  const leetcodeBadge = platform.platform === "leetcode" ? leetcodeRank(platform.contest_top_percentage) : null;
  const ratingColor = ratingColorClass(platform.platform, platform.rating, platform.rank);

  return (
    <li className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 px-4 py-3.5 sm:px-6 md:gap-y-0 md:py-4 ${rowColumns}`}>
      <div className="flex min-w-0 items-center gap-2.5">
        <Image src={logo} alt="" width={24} height={24} className="size-6 shrink-0 object-contain" />
        <div className="min-w-0">
          <h3 className="text-sm font-semibold leading-5">{name}</h3>
          <p className="text-xs leading-5 text-sidebar-muted [overflow-wrap:anywhere]">
            {platform.handle ? <span className="font-mono">{`@${platform.handle}`}</span> : status}
          </p>
          {platform.handle && status ? <p className="text-xs text-sidebar-muted">{status}</p> : null}
        </div>
      </div>

      <dl className={`col-span-full grid gap-2 md:col-span-1 md:col-start-2 md:row-start-1 ${metricColumns}`}>
        <div className="min-w-0">
          <dt className="text-[11px] text-sidebar-muted md:sr-only">Rating</dt>
          <dd className={`font-mono text-sm font-semibold tabular-nums ${ratingColor ?? ""}`}>{rating}</dd>
          {platform.rank ? <dd className={`text-[11px] leading-4 capitalize ${ratingColor ?? "text-sidebar-muted"}`}>{platform.rank}</dd> : null}
          {leetcodeBadge ? <dd className="mt-1"><LeetCodeRankBadge rank={leetcodeBadge} /></dd> : null}
        </div>
        <div className="min-w-0">
          <dt className="text-[11px] text-sidebar-muted md:sr-only">Solved</dt>
          <dd className="font-mono text-sm font-semibold tabular-nums">{countLabel(platform.solved_count, platform.solved_count_complete)}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-[11px] text-sidebar-muted md:sr-only">{platform.contest_label}</dt>
          <dd className="font-mono text-sm font-semibold tabular-nums">{countLabel(platform.contest_count)}</dd>
          {platform.contest_label === "Rated contests" ? <dd aria-hidden="true" className="hidden text-[11px] leading-4 text-sidebar-muted md:block">Rated</dd> : null}
        </div>
      </dl>

      <div className="col-start-2 row-start-1 justify-self-end md:col-start-3">
        {platform.connected ? (
          <button
            type="button"
            aria-label={`View ${name} analytics`}
            onClick={onView}
            className="inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-primary hover:underline hover:underline-offset-4"
          >
            View
            <ArrowRight aria-hidden="true" className="size-3.5 shrink-0" />
          </button>
        ) : (
          <Link
            href="/platforms"
            aria-label={`Connect ${name}`}
            className="inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-primary hover:underline hover:underline-offset-4"
          >
            Connect
            <ArrowRight aria-hidden="true" className="size-3.5 shrink-0" />
          </Link>
        )}
      </div>
    </li>
  );
}

export function CompetitiveOverview({
  overview,
  onSelectPlatform,
}: {
  overview: CompetitiveOverviewResponse;
  onSelectPlatform: (platform: CompetitivePlatform) => void;
}) {
  return (
    <>
      <OverviewTotals overview={overview} />
      <div className="min-w-0 space-y-8">
        <section aria-labelledby="cp-platform-results" className="min-w-0">
          <h2 id="cp-platform-results" className="mb-3 font-display text-xl font-semibold tracking-[-0.02em]">Platform results</h2>
          {!overview.summary.active_platforms ? (
            <p className="mb-3 text-sm leading-6 text-sidebar-muted">Link a platform to track your rating, solves, and contests.</p>
          ) : null}
          <div className="overflow-hidden rounded-xl border border-card-rule bg-white">
          <div aria-hidden="true" className={`hidden items-center gap-x-3 bg-panel-strong px-6 py-3 text-xs font-medium text-sidebar-muted md:grid ${rowColumns}`}>
            <span>Platform</span>
            <div className={`grid gap-2 ${metricColumns}`}>
              <span>Rating</span>
              <span>Solved</span>
              <span>Contests</span>
            </div>
          </div>
          <ul role="list" className="divide-y divide-sidebar-rule">
            {overview.platforms.map((platform) => (
              <PlatformResult key={platform.platform} platform={platform} onView={() => onSelectPlatform(platform.platform)} />
            ))}
          </ul>
          </div>
        </section>
        <CompetitiveActivityList title="Recent activity" activity={overviewActivity(overview)} showPlatform />
      </div>
    </>
  );
}
