"use client";

import { useCallback, useEffect, useState, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, RefreshCw } from "lucide-react";
import { DashboardMobileNav } from "@/components/layout/dashboard-mobile-nav";
import { DashboardSidebar } from "@/components/layout/dashboard-sidebar";
import { listPlatformAccounts, syncPlatformAccount } from "@/features/platforms/api";
import type { PlatformAccount } from "@/features/platforms/types";
import { useAuth } from "@/hooks/use-auth";
import { getApiErrorMessage } from "@/lib/utils";
import { CTFOverview } from "./ctf-overview";
import { CTFtimeAnalyticsView } from "./ctftime-analytics-view";

type Tab = "overview" | "ctftime";

const tabs: readonly { id: Tab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "ctftime", label: "CTFtime" },
];

function DashboardShell({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen bg-sidebar-surface text-sidebar-ink">
      <div className="mx-auto grid min-h-screen w-full grid-cols-1 overflow-x-clip lg:grid-cols-[256px_minmax(0,1fr)]">
        <aside className="hidden bg-sidebar-surface lg:sticky lg:top-0 lg:block lg:h-dvh lg:self-start lg:overflow-y-auto lg:overscroll-y-contain lg:[scrollbar-width:thin] lg:border-r lg:border-sidebar-rule">
          <DashboardSidebar activeItem="ctf" />
        </aside>
        <div className="min-w-0">
          <DashboardMobileNav activeItem="ctf" />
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
    let next: Tab;
    switch (event.key) {
      case "ArrowRight":
      case "ArrowLeft":
        next = current === "overview" ? "ctftime" : "overview";
        break;
      case "Home":
        next = "overview";
        break;
      case "End":
        next = "ctftime";
        break;
      default:
        return;
    }

    event.preventDefault();
    onTabChange(next);
    document.getElementById(`ctf-tab-${next}`)?.focus();
  }

  return (
    <header>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b-2 border-sidebar-ink pb-4 sm:pb-5">
        <h1 className="text-[2rem] font-semibold leading-none tracking-[-0.045em] sm:text-[2.75rem] lg:text-5xl">CTF / Cybersecurity</h1>
        <Link href="/platforms" className="inline-flex min-h-7 items-center gap-2 text-xs font-semibold hover:underline hover:underline-offset-4 sm:text-sm">
          Manage platforms
          <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-sidebar-muted" />
        </Link>
      </div>
      <div role="tablist" aria-label="CTF platform" className="flex flex-wrap gap-x-5 border-b border-sidebar-rule sm:gap-x-7">
        {tabs.map(({ id, label }) => (
          <button
            key={id}
            id={`ctf-tab-${id}`}
            type="button"
            role="tab"
            aria-controls="ctf-active-panel"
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
    <div role="status" aria-label="Loading CTF results" className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="size-10 animate-pulse bg-sidebar-hover" />
        <div className="space-y-2">
          <div className="h-5 w-40 animate-pulse bg-sidebar-rule" />
          <div className="h-3 w-24 animate-pulse bg-sidebar-hover" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-px border border-sidebar-rule bg-sidebar-rule sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="bg-[#f5f5ef] px-4 py-5">
            <div className="h-6 w-16 animate-pulse bg-sidebar-rule" />
            <div className="mt-3 h-3 w-20 animate-pulse bg-sidebar-hover" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function CTFPageContent() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useAuth();
  const [tab, setTab] = useState<Tab>("overview");
  const [account, setAccount] = useState<PlatformAccount | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const loadAccount = useCallback(async () => {
    setIsLoading(true);
    try {
      const accounts = await listPlatformAccounts();
      const ctftime = accounts.find((item) => item.platform === "ctftime") ?? null;
      setAccount(ctftime);
      setCooldownSeconds(ctftime?.sync_cooldown_seconds ?? 0);
      setError(null);
      setSyncError(null);
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, "Could not load your CTFtime team."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthLoading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    const timeout = window.setTimeout(() => void loadAccount(), 0);
    return () => window.clearTimeout(timeout);
  }, [isAuthLoading, loadAccount, router, user]);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const interval = window.setInterval(() => setCooldownSeconds((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(interval);
  }, [cooldownSeconds]);

  const handleSync = async () => {
    if (!account || isSyncing || cooldownSeconds > 0 || (!account.can_sync && account.sync_cooldown_seconds === 0)) return;
    setIsSyncing(true);
    setSyncError(null);
    try {
      const updated = await syncPlatformAccount(account.id);
      setAccount(updated);
      setCooldownSeconds(updated.sync_cooldown_seconds);
    } catch (syncFailure) {
      setSyncError(getApiErrorMessage(syncFailure, "Could not sync this CTFtime team."));
      try {
        const accounts = await listPlatformAccounts();
        const refreshed = accounts.find((item) => item.platform === "ctftime") ?? null;
        setAccount(refreshed);
        setCooldownSeconds(refreshed?.sync_cooldown_seconds ?? 0);
      } catch {
        // Keep the last team data and show the sync error.
      }
    } finally {
      setIsSyncing(false);
    }
  };

  const pending = isAuthLoading || (isLoading && !account && !error) || !user;
  const lastSyncState = account?.ctftime_sync_state;
  const failureReason = lastSyncState?.failure_reason.replaceAll("_", " ");

  function openAnalytics() {
    setTab("ctftime");
    document.getElementById("ctf-tab-ctftime")?.focus();
  }

  return (
    <DashboardShell>
      <PageHeader tab={tab} onTabChange={setTab} />
      <div id="ctf-active-panel" role="tabpanel" aria-labelledby={`ctf-tab-${tab}`} aria-busy={pending || isLoading} tabIndex={0} className="mt-5 min-w-0 sm:mt-7">
        {pending ? <LoadingState /> : (
          <>
            {error ? (
              <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 border-l-2 border-rose-800 bg-rose-50/60 px-3 py-2.5 text-sm text-rose-900 sm:px-4">
                <p>{error}{account ? " Showing the last loaded team data." : ""}</p>
                <button type="button" onClick={() => void loadAccount()} disabled={isLoading} className="inline-flex min-h-9 items-center gap-2 rounded-sm border border-rose-200 bg-white px-3 text-xs font-semibold hover:border-rose-800">
                  <RefreshCw aria-hidden="true" className="size-3.5" />
                  Retry
                </button>
              </div>
            ) : null}
            {syncError ? (
              <p role="alert" className="mb-5 border-l-2 border-rose-800 bg-rose-50/60 px-3 py-2.5 text-sm text-rose-900 sm:px-4">{syncError}</p>
            ) : lastSyncState?.status === "failed" ? (
              <p className="mb-5 border-l-2 border-amber-700 bg-amber-50 px-3 py-2.5 text-sm text-amber-900 sm:px-4">
                The last sync failed{failureReason ? ` (${failureReason})` : ""}.
              </p>
            ) : null}
            {error && !account ? null : tab === "overview" ? (
              <CTFOverview account={account} onView={openAnalytics} />
            ) : (
              <CTFtimeAnalyticsView account={account} onSync={() => void handleSync()} isSyncing={isSyncing} cooldownSeconds={cooldownSeconds} />
            )}
          </>
        )}
      </div>
    </DashboardShell>
  );
}
