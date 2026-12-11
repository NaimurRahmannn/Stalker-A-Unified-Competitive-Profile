"use client";

import { useCallback, useEffect, useState, type KeyboardEvent, type ReactNode } from "react";
import { isAxiosError } from "axios";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { DashboardMobileNav } from "@/components/layout/dashboard-mobile-nav";
import { DashboardSidebar } from "@/components/layout/dashboard-sidebar";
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

type Tab = "overview" | CompetitivePlatform;

const tabs: readonly { id: Tab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "codeforces", label: competitivePlatforms.codeforces.name },
  { id: "atcoder", label: competitivePlatforms.atcoder.name },
  { id: "leetcode", label: competitivePlatforms.leetcode.name },
];

function DashboardShell({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen bg-sidebar-surface text-sidebar-ink">
      <div className="mx-auto grid min-h-screen w-full grid-cols-1 overflow-x-clip lg:grid-cols-[256px_minmax(0,1fr)]">
        <aside className="hidden bg-sidebar-surface lg:sticky lg:top-0 lg:block lg:h-dvh lg:self-start lg:overflow-y-auto lg:overscroll-y-contain lg:[scrollbar-width:thin] lg:border-r lg:border-sidebar-rule">
          <DashboardSidebar activeItem="competitive-programming" />
        </aside>
        <div className="min-w-0">
          <DashboardMobileNav activeItem="competitive-programming" />
          <div className="mx-auto max-w-[76rem] px-4 pt-7 pb-10 sm:px-7 sm:pt-9 lg:px-9 lg:pt-12 xl:px-12">
            {children}
          </div>
        </div>
      </div>
    </main>
  );
}

function PageHeader({ tab, onTabChange }: { tab: Tab; onTabChange: (tab: Tab) => void }) {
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
    <header>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b-2 border-sidebar-ink pb-4 sm:pb-5">
        <h1 className="text-[2rem] font-semibold leading-none tracking-[-0.045em] sm:text-[2.75rem] lg:text-5xl">Competitive programming</h1>
        <Link href="/platforms" className="inline-flex min-h-7 items-center gap-2 text-xs font-semibold text-sidebar-ink hover:underline hover:underline-offset-4 sm:text-sm">
          Manage platforms
          <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-sidebar-muted" />
        </Link>
      </div>
      <div role="tablist" aria-label="Competitive programming platform" className="flex flex-wrap gap-x-4 border-b border-sidebar-rule sm:gap-x-7">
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
            className="min-h-11 border-b-2 border-transparent py-2 text-xs font-medium text-sidebar-muted hover:border-sidebar-rule hover:text-sidebar-ink focus-visible:outline-offset-1 aria-selected:border-sidebar-ink aria-selected:font-semibold aria-selected:text-sidebar-ink sm:min-h-12 sm:text-sm"
          >
            {label}
          </button>
        ))}
      </div>
    </header>
  );
}

function LoadingState() {
  return (
    <div role="status" aria-label="Loading competitive results" className="space-y-7">
      <div className="grid grid-cols-2 gap-px border border-sidebar-rule bg-sidebar-rule sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="bg-[#f5f5ef] px-4 py-5">
            <div className="h-6 w-16 animate-pulse bg-sidebar-rule" />
            <div className="mt-3 h-3 w-20 animate-pulse bg-sidebar-hover" />
          </div>
        ))}
      </div>
      <div className="divide-y divide-sidebar-rule border-y border-sidebar-rule">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="py-4">
            <div className="h-4 w-28 animate-pulse bg-sidebar-hover" />
            <div className="mt-2 h-3 w-20 animate-pulse bg-[#f5f5ef]" />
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
  const [syncing, setSyncing] = useState<Tab | null>(null);
  const [cooldowns, setCooldowns] = useState<Record<Exclude<Tab, "overview">, number>>({ codeforces: 0, atcoder: 0, leetcode: 0 });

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

  const handleSync = async (platform: Exclude<Tab, "overview">) => {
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
    <DashboardShell>
      <PageHeader tab={tab} onTabChange={setTab} />
      <div id="cp-active-panel" role="tabpanel" aria-labelledby={`cp-tab-${tab}`} aria-busy={pending} tabIndex={0} className="mt-5 min-w-0 sm:mt-7">
        {pending ? <LoadingState /> : (
          <>
            {error ? (
              <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 border-l-2 border-rose-800 bg-rose-50/60 px-3 py-2.5 text-sm text-rose-900 sm:px-4">
                <p>{error}{data ? " Showing the last synced data." : ""}</p>
                <button type="button" onClick={() => void loadAnalytics()} className="inline-flex min-h-9 items-center gap-2 rounded-sm border border-rose-200 bg-white px-3 text-xs font-semibold hover:border-rose-800">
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
    </DashboardShell>
  );
}
