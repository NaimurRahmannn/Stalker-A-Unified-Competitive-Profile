"use client";

import { useCallback, useEffect, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, RefreshCw } from "lucide-react";
import { DashboardShell, PageBody, PageHeader, tabClass, tabListClass } from "@/components/layout/dashboard-shell";
import { ContestRecords } from "@/features/contests/components/contest-records";
import { listPlatformAccounts, syncPlatformAccount } from "@/features/platforms/api";
import type { PlatformAccount } from "@/features/platforms/types";
import { useAuth } from "@/hooks/use-auth";
import { getApiErrorMessage } from "@/lib/utils";
import { CTFOverview } from "./ctf-overview";
import { CTFtimeAnalyticsView } from "./ctftime-analytics-view";

type Tab = "overview" | "ctftime" | "contests";

const tabs: readonly { id: Tab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "ctftime", label: "CTFtime" },
  { id: "contests", label: "Contests" },
];

const heading = (
  <PageHeader title="CTF /" accent="Cybersecurity">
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
    document.getElementById(`ctf-tab-${next}`)?.focus();
  }

  return (
    <div role="tablist" aria-label="CTF platform" className={tabListClass}>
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
    <div role="status" aria-label="Loading CTF results" className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="size-10 animate-pulse bg-sidebar-hover" />
        <div className="space-y-2">
          <div className="h-5 w-40 animate-pulse bg-sidebar-rule" />
          <div className="h-3 w-24 animate-pulse bg-sidebar-hover" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-card-rule bg-card-rule sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="bg-panel px-4 py-5">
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
    <DashboardShell activeItem="ctf">
      {heading}
      <PageBody>
        <PageTabs tab={tab} onTabChange={setTab} />
        <div id="ctf-active-panel" role="tabpanel" aria-labelledby={`ctf-tab-${tab}`} aria-busy={pending || isLoading} tabIndex={0} className="mt-5 min-w-0 sm:mt-7">
          {pending ? <LoadingState /> : tab === "contests" ? <ContestRecords domain="ctf" /> : (
            <>
              {error ? (
                <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-900 sm:px-4">
                  <p>{error}{account ? " Showing the last loaded team data." : ""}</p>
                  <button type="button" onClick={() => void loadAccount()} disabled={isLoading} className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-rose-200 bg-white px-3 text-xs font-semibold hover:border-rose-800">
                    <RefreshCw aria-hidden="true" className="size-3.5" />
                    Retry
                  </button>
                </div>
              ) : null}
              {syncError ? (
                <p role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-900 sm:px-4">{syncError}</p>
              ) : lastSyncState?.status === "failed" ? (
                <p className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900 sm:px-4">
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
      </PageBody>
    </DashboardShell>
  );
}
