"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, ChevronDown, Link2, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LeetCodeRankBadge } from "@/features/competitive-programming/components/leetcode-rank-badge";
import { leetcodeRank, type LeetCodeRank } from "@/features/competitive-programming/leetcode-rank";
import { ratingColorClass } from "@/features/competitive-programming/rating-colors";
import { formatCTFPoints, formatCTFRank } from "@/features/ctf/rankings";
import { getPlatformMark, platformLogoSrc } from "@/features/dashboard/data";
import type { CTFYearlyRanking, PlatformAccount } from "@/features/platforms/types";
import { formatPlatformName, formatRelativeTime } from "@/lib/utils";

type PlatformAccountCardProps = {
  account: PlatformAccount;
  onSync: (id: number) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
};

type Stat = { label: string; value: string; color?: string; leetcodeRank?: LeetCodeRank | null };

const count = new Intl.NumberFormat("en");
const rowActionClass = "min-h-11 px-3.5";

function formatRating(rating: number | null) {
  return rating === null ? "Unrated" : count.format(rating);
}

function accountFacts(account: PlatformAccount, rankings: CTFYearlyRanking[]): Stat[] {
  if (account.platform === "codeforces" && account.codeforces_stats) {
    const stats = account.codeforces_stats;
    const ratingColor = ratingColorClass("codeforces", stats.rating, stats.rank);
    return [
      { label: "Rating", value: formatRating(stats.rating), color: ratingColor },
      { label: "Max rating", value: formatRating(stats.max_rating), color: ratingColorClass("codeforces", stats.max_rating, stats.max_rank) },
      { label: "Rank", value: stats.rank ?? "Unranked", color: ratingColor },
      { label: "Solved", value: count.format(stats.solved_count) },
    ];
  }

  if (account.platform === "atcoder" && account.atcoder_stats) {
    const stats = account.atcoder_stats;
    const ratingColor = ratingColorClass("atcoder", stats.current_rating, stats.rating_color);
    return [
      { label: "Current rating", value: formatRating(stats.current_rating), color: ratingColor },
      { label: "Max rating", value: formatRating(stats.max_rating), color: ratingColorClass("atcoder", stats.max_rating) },
      { label: "Color", value: stats.rating_color ?? "Unrated", color: ratingColor },
      { label: "Solved", value: `${count.format(stats.solved_count)}${stats.submission_backfill_complete ? "" : " indexed"}` },
    ];
  }

  if (account.platform === "leetcode" && account.leetcode_stats) {
    const stats = account.leetcode_stats;
    return [
      { label: "Total solved", value: count.format(stats.solved_total) },
      { label: "Easy / Med / Hard", value: [stats.solved_easy, stats.solved_medium, stats.solved_hard].map((value) => count.format(value)).join(" / ") },
      { label: "Contest rating", value: formatRating(stats.current_contest_rating === null ? null : Math.round(stats.current_contest_rating)), leetcodeRank: leetcodeRank(stats.contest_top_percentage) },
      { label: "Contests", value: count.format(stats.attended_contest_count) },
    ];
  }

  const latest = rankings[0];
  if (latest) {
    return [
      { label: `${latest.year} rating`, value: formatCTFPoints(latest.rating_points) },
      { label: "Global rank", value: latest.global_rank === null ? "Unranked" : formatCTFRank(latest.global_rank) },
      { label: "Country rank", value: latest.country_rank === null ? "Unranked" : formatCTFRank(latest.country_rank) },
      { label: "Ranked years", value: count.format(rankings.length) },
    ];
  }

  return [];
}

function AccountFacts({ facts, account }: { facts: Stat[]; account: PlatformAccount }) {
  if (facts.length > 0) {
    return (
      <dl className="grid grid-cols-2 gap-x-3 gap-y-3 px-4 py-4 @min-[29rem]:grid-cols-4 sm:px-6">
        {facts.map(({ label, value, color, leetcodeRank: rank }) => (
          <div key={label} className="min-w-0">
            <dt className="text-[13px] leading-4 text-sidebar-muted">{label}</dt>
            <dd className={`mt-1.5 font-mono text-[15px] font-semibold tabular-nums capitalize [overflow-wrap:anywhere] ${color ?? ""}`}>
              {value}
              {rank ? <LeetCodeRankBadge rank={rank} className="ml-2" /> : null}
            </dd>
          </div>
        ))}
      </dl>
    );
  }

  if (account.platform === "kaggle") {
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-4 text-sm sm:px-6">
        <span className="text-sidebar-muted">Manage Kaggle statistics on Datathons.</span>
        <Link href="/datathon" className="inline-flex items-center gap-1 font-semibold text-primary hover:underline hover:underline-offset-4">
          Open Datathons
          <ArrowRight aria-hidden="true" className="size-3.5 shrink-0" />
        </Link>
      </div>
    );
  }

  return (
    <p className="px-4 py-4 text-sm leading-5 text-sidebar-muted sm:px-6">
      {account.ctf_team_profile
        ? "No yearly ranking is available for this team yet."
        : account.last_synced_at ? "No statistics are available for this account yet." : "Awaiting first sync."}
    </p>
  );
}

function YearlyRankings({ rankings }: { rankings: CTFYearlyRanking[] }) {
  return (
    <details className="group border-t border-card-rule">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 text-sm font-semibold text-primary hover:underline sm:px-6 hover:underline-offset-4 [&::-webkit-details-marker]:hidden">
        <ChevronDown aria-hidden="true" className="size-3.5 shrink-0 transition-transform group-open:rotate-180" />
        Yearly rankings
      </summary>
      <table className="w-full table-fixed border-t border-sidebar-rule text-left text-xs">
        <caption className="sr-only">CTFtime standings by year</caption>
        <thead className="bg-panel-strong text-[11px] text-sidebar-muted">
          <tr>
            <th scope="col" className="w-[16%] px-1.5 py-2 font-medium sm:px-6">Year</th>
            <th scope="col" className="px-1.5 py-2 text-right font-medium sm:px-6">Global</th>
            <th scope="col" className="px-1.5 py-2 text-right font-medium sm:px-6">Country</th>
            <th scope="col" className="px-1.5 py-2 text-right font-medium sm:px-6">Rating</th>
            <th scope="col" className="px-1.5 py-2 text-right font-medium [overflow-wrap:anywhere] sm:px-6">Organizer</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-sidebar-rule font-mono tabular-nums">
          {rankings.map((ranking) => (
            <tr key={ranking.year}>
              <th scope="row" className="px-1.5 py-2 font-semibold sm:px-6">{ranking.year}</th>
              <td className="px-1.5 py-2 text-right [overflow-wrap:anywhere] sm:px-6">{formatCTFRank(ranking.global_rank)}</td>
              <td className="px-1.5 py-2 text-right [overflow-wrap:anywhere] sm:px-6">{formatCTFRank(ranking.country_rank)}</td>
              <td className="px-1.5 py-2 text-right [overflow-wrap:anywhere] sm:px-6">{formatCTFPoints(ranking.rating_points)}</td>
              <td className="px-1.5 py-2 text-right [overflow-wrap:anywhere] sm:px-6">{formatCTFPoints(ranking.organizer_points)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

export function PlatformAccountCard({ account, onSync, onDelete }: PlatformAccountCardProps) {
  const [isSyncing, setIsSyncing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(account.sync_cooldown_seconds);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const intervalId = window.setInterval(
      () => setCooldownSeconds((value) => Math.max(0, value - 1)),
      1000,
    );
    return () => window.clearInterval(intervalId);
  }, [cooldownSeconds]);

  const isBusy = isSyncing || isDeleting;
  const unavailable = !account.can_sync && account.sync_cooldown_seconds === 0;
  const isSyncDisabled = isBusy || cooldownSeconds > 0 || unavailable;
  const syncLabel = isSyncing
    ? "Syncing…"
    : cooldownSeconds > 0 ? `Try again in ${cooldownSeconds}s` : unavailable ? "Sync unavailable" : "Sync";
  const isTeam = account.platform === "ctftime";
  const platformName = account.platform === "atcoder" ? "AtCoder" : account.platform === "leetcode" ? "LeetCode" : formatPlatformName(account.platform);
  const mark = getPlatformMark(account.platform);
  const displayHandle = isTeam ? `Team #${account.handle}` : `@${account.handle}`;
  const team = isTeam ? account.ctf_team_profile : null;
  const rankings = team ? [...team.yearly_rankings].sort((a, b) => b.year - a.year) : [];
  const facts = accountFacts(account, rankings);
  const validationLabel = isTeam
    ? (account.handle_validated ? "Team found" : "Team not validated")
    : (account.handle_validated ? "Handle valid" : "Handle not validated");
  const failure = isTeam && account.ctftime_sync_state?.status === "failed"
    ? account.ctftime_sync_state.failure_reason.replaceAll("_", " ")
    : null;
  const atCoderStatus = account.platform === "atcoder" ? account.atcoder_sync_state?.overall_status : null;

  async function handleSync() {
    if (isSyncDisabled) return;
    setIsSyncing(true);
    try { await onSync(account.id); } finally { setIsSyncing(false); }
  }

  async function handleDelete() {
    if (isBusy || !window.confirm(`Remove ${displayHandle} from ${platformName}?`)) return;
    setIsDeleting(true);
    try { await onDelete(account.id); } finally { setIsDeleting(false); }
  }

  return (
    <article aria-labelledby={`platform-account-${account.id}`} className="@container min-w-0 overflow-hidden rounded-xl border border-card-rule bg-white">
      <div className="grid min-w-0 items-center gap-x-5 @min-[33rem]:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex min-w-0 items-start gap-3 px-4 pt-5 pb-4 sm:px-6 sm:pb-5">
          <span className="grid size-9 shrink-0 place-items-center">
            {mark ? <Image src={platformLogoSrc[mark]} alt="" width={28} height={28} className="size-7 object-contain" /> : <Link2 aria-hidden="true" className="size-5 text-sidebar-muted" />}
          </span>
          <div className="min-w-0">
            <h3 id={`platform-account-${account.id}`} className="text-sm font-semibold tracking-tight sm:text-base">{platformName}</h3>
            {account.profile_url ? (
              <a href={account.profile_url} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-full items-baseline gap-1 font-mono text-[11px] leading-5 text-sidebar-muted underline decoration-sidebar-rule underline-offset-4 hover:text-sidebar-ink">
                <span className="min-w-0 [overflow-wrap:anywhere]">{displayHandle}</span>
                <ArrowUpRight aria-hidden="true" className="size-3 shrink-0 self-center" />
              </a>
            ) : <p className="font-mono text-[11px] leading-5 text-sidebar-muted [overflow-wrap:anywhere]">{displayHandle}</p>}
            {team ? <p className="mt-0.5 text-xs font-medium [overflow-wrap:anywhere]">{team.name}{team.country ? ` · ${team.country}` : ""}</p> : null}
            <ul role="list" className="mt-1.5 flex flex-wrap items-baseline gap-x-4 gap-y-0.5 text-[13px] leading-5 text-sidebar-muted">
              <li className={account.handle_validated ? "font-medium text-success" : undefined}>{validationLabel}</li>
              {!isTeam ? <li>{account.ownership_verified ? "Ownership verified" : "Ownership not verified"}</li> : null}
              <li>
                {account.last_synced_at
                  ? <>Last synced <time dateTime={account.last_synced_at}>{formatRelativeTime(account.last_synced_at)}</time></>
                  : "Never synced"}
              </li>
            </ul>
          </div>
        </div>

        <div className="order-last min-w-0 border-t border-card-rule bg-panel @min-[33rem]:col-span-2">
          <AccountFacts facts={facts} account={account} />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 px-4 pb-4 @min-[33rem]:justify-end @min-[33rem]:pb-0 sm:px-6">
          {account.platform !== "kaggle" ? (
            <Button type="button" variant="outline" size="sm" onClick={handleSync} disabled={isSyncDisabled} loading={isSyncing} className={rowActionClass}>
              {!isSyncing ? <RefreshCw aria-hidden="true" className="size-3.5" /> : null}
              {syncLabel}
            </Button>
          ) : null}
          <Button type="button" variant="outline" size="sm" onClick={handleDelete} disabled={isBusy} loading={isDeleting} className={`${rowActionClass} text-rose-800`}>
            {!isDeleting ? <Trash2 aria-hidden="true" className="size-3.5" /> : null}
            {isDeleting ? "Removing…" : "Delete"}
          </Button>
        </div>
      </div>
      {failure !== null ? (
        <p className="mx-4 my-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900 [overflow-wrap:anywhere]">Last sync failed{failure ? ` (${failure})` : ""}.</p>
      ) : null}
      {atCoderStatus === "partial" || atCoderStatus === "failed" ? (
        <p className="mx-4 my-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          {atCoderStatus === "partial" ? "AtCoder partially updated. Cached data is shown when available." : "The last AtCoder sync failed."}
        </p>
      ) : null}
      {rankings.length ? <YearlyRankings rankings={rankings} /> : null}
    </article>
  );
}
