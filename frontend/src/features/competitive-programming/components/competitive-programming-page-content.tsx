"use client";

import { useCallback, useEffect, useState, type KeyboardEvent } from "react";
import { isAxiosError } from "axios";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell, PageBody, PageHeader, tabClass, tabListClass } from "@/components/layout/dashboard-shell";
import { ContestRecords } from "@/features/contests/components/contest-records";
import { syncPlatformAccount } from "@/features/platforms/api";
import { useAuth } from "@/hooks/use-auth";
import { getApiErrorMessage } from "@/lib/utils";
import { getAtCoderAnalytics, getCodeforcesAnalytics, getCompetitiveProgrammingOverview, getLeetCodeAnalytics } from "../api";
import { competitivePlatforms, type CompetitivePlatform } from "../platforms";
import type { AtCoderAnalyticsResponse, CodeforcesAnalyticsResponse, CompetitiveOverviewResponse, LeetCodeAnalyticsResponse } from "../types";
import { AtCoderAnalyticsView } from "./atcoder-analytics-view";
import { CodeforcesAnalyticsView } from "./codeforces-analytics-view";
import { CompetitiveOverview } from "./competitive-overview";
import { LeetCodeAnalyticsView } from "./leetcode-analytics-view";

type Tab = "overview" | CompetitivePlatform | "contests";

const tabs: readonly { id: Tab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "codeforces", label: competitivePlatforms.codeforces.name },
  { id: "atcoder", label: competitivePlatforms.atcoder.name },
  { id: "leetcode", label: competitivePlatforms.leetcode.name },
  { id: "contests", label: "Contests" },
];

const heading = (
  <PageHeader title="Competitive" accent="programming">
    <Link href="/platforms" className="ui-button ui-button-lg ui-button-secondary">
      Manage platforms
      <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
    </Link>
  </PageHeader>
);

function PageTabs({ tab, onTabChange }: { tab: Tab; onTabChange: (tab: Tab) => void }) {
  function moveTab(event: KeyboardEvent<HTMLButtonElement>, current: Tab) {
    const index = tabs.findIndex((item) => item.id === current);
    const offset = event.key === "ArrowRight" ? 1 : -1;
    let next: Tab;
    switch (event.key) {
      case "ArrowRight":
      case "ArrowLeft":
        next = tabs[(index + offset + tabs.length) % tabs.length].id;
        break;
      case "Home":
        next = tabs[0].id;
        break;
      case "End":
        next = tabs[tabs.length - 1].id;
        break;
      default:
        return;
    }

    event.preventDefault();
    onTabChange(next);
    document.getElementById(`cp-tab-${next}`)?.focus();
  }

  return (
    <div role="tablist" aria-label="Competitive programming platform" className={tabListClass}>
      {tabs.map(({ id, label }) => (
        <button
          key={id}
          id={`cp-tab-${id}`}
          type="button"
          role="tab"
          aria-controls="cp-active-panel"
          aria-selected={tab === id}
          tabIndex={tab === id ? 0 : -1}
          onClick={() => onTabChange(id)}
          onKeyDown={(event) => moveTab(event, id)}
          className={tabClass}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function LoadingState() {
  return (
    <div role="status" aria-label="Loading competitive results" className="space-y-7">
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-card-rule bg-card-rule sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="bg-panel px-4 py-5">
            <div className="h-6 w-16 animate-pulse bg-sidebar-rule" />
            <div className="mt-3 h-3 w-20 animate-pulse bg-sidebar-hover" />
          </div>
        ))}
      </div>
      <div className="divide-y divide-sidebar-rule overflow-hidden rounded-xl border border-card-rule px-4">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="py-4">
            <div className="h-4 w-28 animate-pulse bg-sidebar-hover" />
            <div className="mt-2 h-3 w-20 animate-pulse bg-panel" />
          </div>
        ))}
      </div>
    </div>
  );
}

function retryAfterSeconds(error: unknown) {
  if (!isAxiosError(error) || error.response?.status !== 429) return null;
  const value = (error.response.data as { retry_after_seconds?: unknown } | undefined)?.retry_after_seconds;
  return typeof value === "number" && value > 0 ? Math.ceil(value) : null;
}

export function CompetitiveProgrammingPageContent() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useAuth();
  const [tab, setTab] = useState<Tab>("overview");
  const [overview, setOverview] = useState<CompetitiveOverviewResponse | null>(null);
  const [codeforces, setCodeforces] = useState<CodeforcesAnalyticsResponse | null>(null);
  const [atcoder, setAtCoder] = useState<AtCoderAnalyticsResponse | null>(null);
  const [leetcode, setLeetCode] = useState<LeetCodeAnalyticsResponse | null>(null);
  const [errors, setErrors] = useState<Partial<Record<Tab, string>>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [syncing, setSyncing] = useState<CompetitivePlatform | null>(null);
  const [cooldowns, setCooldowns] = useState<Record<CompetitivePlatform, number>>({ codeforces: 0, atcoder: 0, leetcode: 0 });

  const loadAnalytics = useCallback(async () => {
    const results = await Promise.allSettled([getCompetitiveProgrammingOverview(), getCodeforcesAnalytics(), getAtCoderAnalytics(), getLeetCodeAnalytics()]);
    setOverview((current) => results[0].status === "fulfilled" ? results[0].value : current);
    setCodeforces((current) => {
      if (results[1].status === "fulfilled") return results[1].value;
      return current;
    });
    setAtCoder((current) => {
      if (results[2].status === "fulfilled") return results[2].value;
      return current;
    });
    setLeetCode((current) => {
      if (results[3].status === "fulfilled") return results[3].value;
      return current;
    });
    setErrors({
      ...(results[0].status === "rejected" ? { overview: getApiErrorMessage(results[0].reason, "Could not load the competitive overview.") } : {}),
      ...(results[1].status === "rejected" ? { codeforces: getApiErrorMessage(results[1].reason, "Could not load Codeforces analytics.") } : {}),
      ...(results[2].status === "rejected" ? { atcoder: getApiErrorMessage(results[2].reason, "Could not load AtCoder analytics.") } : {}),
      ...(results[3].status === "rejected" ? { leetcode: getApiErrorMessage(results[3].reason, "Could not load LeetCode analytics.") } : {}),
    });
    const codeforcesResult = results[1];
    const atcoderResult = results[2];
    const leetcodeResult = results[3];
    if (codeforcesResult.status === "fulfilled") {
      const seconds = codeforcesResult.value.account?.sync_cooldown_seconds ?? 0;
      setCooldowns((value) => ({ ...value, codeforces: seconds }));
    }
    if (atcoderResult.status === "fulfilled") {
      const seconds = atcoderResult.value.account?.sync_cooldown_remaining_seconds ?? 0;
      setCooldowns((value) => ({ ...value, atcoder: seconds }));
    }
    if (leetcodeResult.status === "fulfilled") {
      const seconds = leetcodeResult.value.account?.sync_cooldown_seconds ?? 0;
      setCooldowns((value) => ({ ...value, leetcode: seconds }));
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (isAuthLoading) return;
    if (!user) { router.replace("/login"); return; }
    const timeout = window.setTimeout(() => void loadAnalytics(), 0);
    return () => window.clearTimeout(timeout);
  }, [isAuthLoading, loadAnalytics, router, user]);

  useEffect(() => {
    if (!Object.values(cooldowns).some((value) => value > 0)) return;
    const interval = window.setInterval(() => setCooldowns((value) => ({ codeforces: Math.max(0, value.codeforces - 1), atcoder: Math.max(0, value.atcoder - 1), leetcode: Math.max(0, value.leetcode - 1) })), 1000);
    return () => window.clearInterval(interval);
  }, [cooldowns]);

  const handleSync = async (platform: CompetitivePlatform) => {
    const account = platform === "codeforces" ? codeforces?.account : platform === "atcoder" ? atcoder?.account : leetcode?.account;
    if (!account || syncing || cooldowns[platform] > 0) return;
    setSyncing(platform);
    try {
      const result = await syncPlatformAccount(account.id);
      if (platform === "atcoder" && result.status === "partial") toast.warning("AtCoder partially updated. Cached data is still being shown for one source.");
      else if (platform === "atcoder" && result.sources && Object.values(result.sources).every((source) => source.status === "skipped_fresh")) toast.info("Your AtCoder data is already fresh.");
      else toast.success(`${platform === "atcoder" ? "AtCoder" : platform === "leetcode" ? "LeetCode" : "Codeforces"} analytics updated.`);
      await loadAnalytics();
    } catch (syncError) {
      const retry = retryAfterSeconds(syncError);
      if (retry) setCooldowns((value) => ({ ...value, [platform]: retry }));
      toast.error(getApiErrorMessage(syncError, `Could not sync ${platform === "atcoder" ? "AtCoder" : platform === "leetcode" ? "LeetCode" : "Codeforces"}. Please try again.`));
      await loadAnalytics();
    } finally { setSyncing(null); }
  };

  const pending = isAuthLoading || isLoading || !user;
  const data = tab === "overview" ? overview : tab === "codeforces" ? codeforces : tab === "atcoder" ? atcoder : leetcode;
  const error = errors[tab];

  function openPlatform(platform: CompetitivePlatform) {
    setTab(platform);
    document.getElementById(`cp-tab-${platform}`)?.focus();
  }

  return (
    <DashboardShell activeItem="competitive-programming">
      {heading}
      <PageBody>
        <PageTabs tab={tab} onTabChange={setTab} />
        <div id="cp-active-panel" role="tabpanel" aria-labelledby={`cp-tab-${tab}`} aria-busy={pending} tabIndex={0} className="mt-5 min-w-0 sm:mt-7">
          {pending ? <LoadingState /> : tab === "contests" ? <ContestRecords domain="competitive_programming" /> : (
            <>
              {error ? (
                <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-900 sm:px-4">
                  <p>{error}{data ? " Showing the last synced data." : ""}</p>
                  <button type="button" onClick={() => void loadAnalytics()} className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-rose-200 bg-white px-3 text-xs font-semibold hover:border-rose-800">
                    <RefreshCw aria-hidden="true" className="size-3.5" />
                    Retry
                  </button>
                </div>
              ) : null}
              {tab === "overview" && overview ? <CompetitiveOverview overview={overview} onSelectPlatform={openPlatform} /> : null}
              {tab === "codeforces" && codeforces ? <CodeforcesAnalyticsView analytics={codeforces} onSync={() => void handleSync("codeforces")} isSyncing={syncing === "codeforces"} cooldownSeconds={cooldowns.codeforces} /> : null}
              {tab === "atcoder" && atcoder ? <AtCoderAnalyticsView analytics={atcoder} onSync={() => void handleSync("atcoder")} isSyncing={syncing === "atcoder"} cooldownSeconds={cooldowns.atcoder} /> : null}
              {tab === "leetcode" && leetcode ? <LeetCodeAnalyticsView analytics={leetcode} onSync={() => void handleSync("leetcode")} isSyncing={syncing === "leetcode"} cooldownSeconds={cooldowns.leetcode} /> : null}
            </>
          )}
        </div>
      </PageBody>
    </DashboardShell>
  );
}
