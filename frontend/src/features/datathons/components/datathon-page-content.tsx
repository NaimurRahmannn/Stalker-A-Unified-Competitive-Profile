"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { isAxiosError } from "axios";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowRight, ArrowUpRight, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { DashboardMobileNav } from "@/components/layout/dashboard-mobile-nav";
import { DashboardSidebar } from "@/components/layout/dashboard-sidebar";
import { connectPlatformAccount, deletePlatformAccount, listPlatformAccounts, updatePlatformAccount } from "@/features/platforms/api";
import type { PlatformAccount } from "@/features/platforms/types";
import { useAuth } from "@/hooks/use-auth";
import type { User } from "@/features/auth/types";
import { getApiErrorMessage } from "@/lib/utils";
import { getKaggleCapabilities, getKaggleOverview, getKaggleSyncStatus, requestKaggleSync } from "../api";
import { formatPoints, formatRank, formatTier, formatTimestamp } from "../formatters";
import type { KaggleCapabilitiesResponse, KaggleCollectionRunStatus, KaggleOverviewResponse, KaggleSyncStatusResponse } from "../types";
import { KaggleAccountPanel } from "./kaggle-account-panel";
import { KaggleManualEditor } from "./kaggle-manual-editor";
import { KaggleTierIcon } from "./kaggle-tier-icon";
import { KaggleTrackCard, trackLabels } from "./kaggle-track-card";

type Tab = "overview" | "kaggle";

const activeStatuses: KaggleCollectionRunStatus[] = ["queued", "running", "retrying"];
const rankingTracks = ["competitions", "code", "datasets"] as const;
const standingColumns = "sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,0.9fr)]";
const actionClass = "inline-flex min-h-9 shrink-0 items-center justify-center gap-2 rounded-sm border border-sidebar-rule bg-white px-3 text-xs font-semibold hover:enabled:border-sidebar-ink hover:enabled:bg-[#f5f5ef]";

function Shell({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen bg-sidebar-surface text-sidebar-ink">
      <div className="mx-auto grid min-h-screen w-full grid-cols-1 overflow-x-clip lg:grid-cols-[256px_minmax(0,1fr)]">
        <aside className="hidden bg-sidebar-surface lg:sticky lg:top-0 lg:block lg:h-dvh lg:self-start lg:overflow-y-auto lg:overscroll-y-contain lg:[scrollbar-width:thin] lg:border-r lg:border-sidebar-rule">
          <DashboardSidebar activeItem="datathon" />
        </aside>
        <div className="min-w-0">
          <DashboardMobileNav activeItem="datathon" />
          <div className="mx-auto max-w-[76rem] px-4 pt-7 pb-10 sm:px-7 sm:pt-9 lg:px-9 lg:pt-12 xl:px-12">
            {children}
          </div>
        </div>
      </div>
    </main>
  );
}

function Header({ tab, setTab }: { tab: Tab; setTab: (tab: Tab) => void }) {
  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, current: Tab) {
    let next: Tab;
    switch (event.key) {
      case "ArrowLeft":
      case "ArrowRight":
        next = current === "overview" ? "kaggle" : "overview";
        break;
      case "Home":
        next = "overview";
        break;
      case "End":
        next = "kaggle";
        break;
      default:
        return;
    }
    event.preventDefault();
    setTab(next);
    document.getElementById(`datathon-tab-${next}`)?.focus();
  }

  return (
    <header>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b-2 border-sidebar-ink pb-4 sm:pb-5">
        <h1 className="text-[2rem] font-semibold leading-none tracking-[-0.045em] sm:text-[2.75rem] lg:text-5xl">Datathons / Data Science</h1>
        <Link href="/platforms" className="inline-flex min-h-7 items-center gap-2 text-xs font-semibold hover:underline hover:underline-offset-4 sm:text-sm">
          Manage platforms
          <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-sidebar-muted" />
        </Link>
      </div>
      <div role="tablist" aria-label="Datathon views" className="flex flex-wrap gap-x-5 border-b border-sidebar-rule sm:gap-x-7">
        {(["overview", "kaggle"] as const).map((item) => (
          <button key={item} id={`datathon-tab-${item}`} type="button" role="tab"
            aria-controls={`datathon-panel-${item}`} aria-selected={tab === item} tabIndex={tab === item ? 0 : -1}
            onClick={() => setTab(item)} onKeyDown={(event) => onTabKeyDown(event, item)}
            className="min-h-11 border-b-2 border-transparent py-2 text-xs font-medium text-sidebar-muted hover:border-sidebar-rule hover:text-sidebar-ink focus-visible:outline-offset-1 aria-selected:border-sidebar-ink aria-selected:font-semibold aria-selected:text-sidebar-ink sm:min-h-12 sm:text-sm"
          >
            {item === "overview" ? "Overview" : "Kaggle"}
          </button>
        ))}
      </div>
    </header>
  );
}

function LoadingRankings() {
  return (
    <div className="divide-y divide-sidebar-rule border-y border-sidebar-rule" role="status" aria-label="Loading Datathon dashboard">
      {rankingTracks.map((track) => (
        <div key={track} className="flex gap-4 py-4">
          <div className="h-4 w-24 animate-pulse bg-sidebar-hover" />
          <div className="h-4 w-20 animate-pulse bg-[#f5f5ef]" />
        </div>
      ))}
    </div>
  );
}

function KaggleStandings({ overview, onEdit }: { overview: KaggleOverviewResponse; onEdit: () => void }) {
  const collected = overview.last_successful_at !== null;

  return (
    <section aria-labelledby="kaggle-standings-heading" className="min-w-0">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <h2 id="kaggle-standings-heading" className="text-lg font-semibold tracking-tight">Kaggle standings</h2>
        <button type="button" onClick={onEdit} className={actionClass}>
          Edit statistics
          <ArrowRight aria-hidden="true" className="size-3.5" />
        </button>
      </div>
      <div aria-hidden="true" className={`hidden items-center gap-3 border-y border-sidebar-rule bg-[#f5f5ef] px-3 py-2 text-xs font-medium text-sidebar-muted sm:grid ${standingColumns}`}>
        <span>Track</span><span>Global rank</span><span>Tier</span><span className="text-right">Ranking points</span>
      </div>
      <ul role="list" className="divide-y divide-sidebar-rule border-y border-sidebar-rule sm:border-t-0">
        {rankingTracks.map((track) => {
          const manual = overview.manual_tracks?.[track];
          const stats = overview.tracks[track];
          const shown = manual ?? stats;
          const rank = formatRank(shown.global_rank, shown.rank_status, collected || !!manual);
          const source = manual ? "Self reported" : collected && (stats.source || stats.data_collected_at || stats.rank_status !== "unknown") ? "Collected" : null;

          return (
            <li key={track} className={`grid items-center gap-x-3 gap-y-2 px-3 py-3.5 first:bg-[#f9f9f6] sm:py-4 ${standingColumns}`}>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold">{trackLabels[track]}</h3>
                {source ? <p className="mt-0.5 text-xs text-sidebar-muted">{source}</p> : null}
              </div>
              <dl className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,0.9fr)] items-center gap-3 sm:col-span-3 sm:grid-cols-[subgrid]">
                <div className="min-w-0">
                  <dt className="text-[11px] text-sidebar-muted sm:sr-only">Global rank</dt>
                  <dd className={`mt-1 font-mono text-sm font-semibold tabular-nums [overflow-wrap:anywhere] sm:mt-0 ${shown.global_rank === null ? "text-sidebar-muted" : ""}`}>{rank}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-[11px] text-sidebar-muted sm:sr-only">Tier</dt>
                  <dd className="mt-1 flex items-center gap-1.5 text-xs font-medium [overflow-wrap:anywhere] sm:mt-0 sm:text-sm">
                    <KaggleTierIcon tier={shown.tier} className="size-4 shrink-0 sm:size-5" />
                    {formatTier(shown.tier)}
                  </dd>
                </div>
                <div className="min-w-0 sm:text-right">
                  <dt className="text-[11px] text-sidebar-muted sm:sr-only">Ranking points</dt>
                  <dd className="mt-1 font-mono text-xs font-medium tabular-nums [overflow-wrap:anywhere] sm:mt-0 sm:text-sm">{formatPoints(shown.points)}</dd>
                </div>
              </dl>
            </li>
          );
        })}
      </ul>
      {rankingTracks.some((track) => overview.manual_tracks?.[track]) ? (
        <p className="mt-3 text-xs leading-5 text-sidebar-muted">Self reported entries take precedence over collected statistics for that track.</p>
      ) : null}
    </section>
  );
}

function KaggleRankingTracks({ overview }: { overview: KaggleOverviewResponse }) {
  return (
    <section aria-labelledby="kaggle-ranking-heading" className="min-w-0">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <h2 id="kaggle-ranking-heading" className="text-lg font-semibold tracking-tight">Kaggle ranking tracks</h2>
        <a href="#manual-kaggle-heading" className={actionClass}>
          Edit statistics
          <ArrowDown aria-hidden="true" className="size-3.5" />
        </a>
      </div>
      <div className="divide-y divide-sidebar-rule border-y border-sidebar-rule">
        {rankingTracks.map((track) => {
          const manual = overview.manual_tracks?.[track];
          return <KaggleTrackCard key={track} track={track} statistics={manual ?? overview.tracks[track]} collected={!!manual || overview.last_successful_at !== null} manual={!!manual} />;
        })}
      </div>
    </section>
  );
}

export function syncErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const status = error.response?.status;
    if (status === 429) {
      const seconds = (error.response?.data as { retry_after_seconds?: unknown } | undefined)?.retry_after_seconds;
      return typeof seconds === "number" && seconds > 0 ? `Sync cooldown is active. Try again in ${Math.ceil(seconds)} seconds.` : "Sync cooldown is active. Try again later.";
    }
    if (status === 503) return "Kaggle collection is unavailable right now.";
    if (status === 404) return "Link a Kaggle account before syncing.";
    if (status === 409) return "The Kaggle account link needs correction. Try reconnecting it.";
    if (status === 401 || status === 403) return "Your session cannot request this sync. Please sign in again.";
    if (status === 400) return "This sync request could not be accepted.";
  }
  return "Could not request Kaggle collection. Please try again.";
}

export function KaggleRunPanel({ capabilities, run, account, syncing, pollError, onSync }: {
  capabilities: KaggleCapabilitiesResponse | null;
  run: KaggleSyncStatusResponse | null;
  account: PlatformAccount;
  syncing: boolean;
  pollError: string | null;
  onSync: () => void;
}) {
  const status = run?.status ?? "not_started";
  const messages: Record<KaggleCollectionRunStatus, string> = {
    not_started: "No collection has been requested.",
    queued: "Waiting for collection worker.",
    running: "Collecting profile statistics.",
    retrying: "Collection temporarily failed. A retry is scheduled.",
    succeeded: "Statistics collection completed.",
    failed: "Collection failed. Previously cached data is still available.",
    cancelled: "Collection was cancelled.",
  };

  return (
    <section aria-labelledby="kaggle-sync-heading" className="min-w-0 border-t border-sidebar-rule pt-4">
      <h2 id="kaggle-sync-heading" className="text-lg font-semibold tracking-tight">Collection status</h2>
      <div role="status" className="mt-2 text-sm leading-6 text-sidebar-muted">
        <p>{messages[status]}</p>
        {run?.run_id ? <p className="font-mono text-[11px] [overflow-wrap:anywhere]">Run #{run.run_id} · @{account.handle}</p> : null}
        {run?.status === "retrying" && run.next_attempt_at ? <p className="text-xs">Next retry <time dateTime={run.next_attempt_at}>{formatTimestamp(run.next_attempt_at)}</time></p> : null}
      </div>
      {capabilities?.can_request_sync ? (
        <button type="button" onClick={onSync} disabled={syncing || activeStatuses.includes(status)} className={actionClass + " mt-3"}>
          {syncing ? <Loader2 aria-hidden="true" className="size-3.5 animate-spin" /> : <RefreshCw aria-hidden="true" className="size-3.5" />}
          Sync Kaggle Statistics
        </button>
      ) : (
        <p className="mt-3 border-l-2 border-sidebar-rule bg-[#f5f5ef] px-3 py-2.5 text-sm text-sidebar-muted">Kaggle synchronization is not available yet.</p>
      )}
      {pollError ? <p role="alert" className="mt-3 text-sm leading-5 text-rose-800">{pollError}</p> : null}
    </section>
  );
}

export function DatathonPageContent() {
  const router = useRouter();
  const { user, isLoading: authLoading, logout } = useAuth();
  const [tab, setTab] = useState<Tab>("overview");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [account, setAccount] = useState<PlatformAccount | null>(null);
  const [overview, setOverview] = useState<KaggleOverviewResponse | null>(null);
  const [capabilities, setCapabilities] = useState<KaggleCapabilitiesResponse | null>(null);
  const [run, setRun] = useState<KaggleSyncStatusResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pollError, setPollError] = useState<string | null>(null);
  const [pollStopped, setPollStopped] = useState(false);
  const [loadedOwnerId, setLoadedOwnerId] = useState<User["id"] | null>(null);
  const generation = useRef(0);
  const ownerId = useRef<User["id"] | null>(null);
  const identity = useRef<string | null>(null);
  const pollCount = useRef(0);
  const pollFailures = useRef(0);
  const syncLock = useRef(false);
  const mutationLock = useRef(false);
  const focusManualEditor = useRef(false);

  const handleExpiredSession = useCallback((requestError: unknown) => {
    if (isAxiosError(requestError) && requestError.response?.status === 401) {
      logout();
      router.replace("/login");
      return true;
    }
    return false;
  }, [logout, router]);

  const loadData = useCallback(async (requestedOwnerId: User["id"]) => {
    const version = ++generation.current;
    if (ownerId.current !== requestedOwnerId) {
      ownerId.current = requestedOwnerId;
      identity.current = null;
      syncLock.current = false;
      setSyncing(false);
      setAccount(null);
      setOverview(null);
      setRun(null);
      setCapabilities(null);
      setLoadedOwnerId(requestedOwnerId);
    }
    setLoading(true);
    setError(null);
    try {
      const [accountsResult, abilityResult] = await Promise.allSettled([listPlatformAccounts(), getKaggleCapabilities()]);
      if (version !== generation.current) return;
      if (accountsResult.status === "rejected") throw accountsResult.reason;
      const accounts = accountsResult.value;
      if (abilityResult.status === "fulfilled") setCapabilities(abilityResult.value);
      else {
        if (handleExpiredSession(abilityResult.reason)) return;
        setCapabilities(null);
        setError("Could not check whether Kaggle collection is available.");
      }
      const linked = accounts.find((item) => item.platform === "kaggle") ?? null;
      const key = linked ? `${linked.id}:${linked.handle}` : null;
      if (key !== identity.current) {
        identity.current = key;
        setOverview(null);
        setRun(null);
        setPollError(null);
        setPollStopped(false);
        pollCount.current = 0;
        pollFailures.current = 0;
      }
      setAccount(linked);
      if (!linked) return;
      const results = await Promise.allSettled([getKaggleOverview(), getKaggleSyncStatus()]);
      if (version !== generation.current || identity.current !== key) return;
      if (results[0].status === "fulfilled") setOverview(results[0].value);
      else {
        if (handleExpiredSession(results[0].reason)) return;
        setError(getApiErrorMessage(results[0].reason, "Could not load cached Kaggle rankings."));
      }
      if (results[1].status === "fulfilled") setRun(results[1].value);
      else {
        if (handleExpiredSession(results[1].reason)) return;
        setError((current) => current ?? "Could not load Kaggle collection status.");
      }
    } catch (loadError) {
      if (version === generation.current && !handleExpiredSession(loadError)) setError(getApiErrorMessage(loadError, "Could not load your Kaggle account."));
    } finally {
      if (version === generation.current) setLoading(false);
    }
  }, [handleExpiredSession]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      generation.current++;
      identity.current = null;
      router.replace("/login");
      return;
    }
    const timer = window.setTimeout(() => void loadData(user.id), 0);
    const activeGeneration = generation;
    return () => { window.clearTimeout(timer); activeGeneration.current++; };
  }, [authLoading, user?.id, router, loadData, user]);

  async function mutateAccount(operation: () => Promise<void>, success: string) {
    if (mutationLock.current || !user) return;
    mutationLock.current = true;
    setBusy(true);
    generation.current++;
    identity.current = null;
    syncLock.current = false;
    setSyncing(false);
    setOverview(null);
    setRun(null);
    setPollError(null);
    setPollStopped(false);
    try {
      await operation();
      await loadData(user.id);
      toast.success(success);
    } catch (mutationError) {
      if (handleExpiredSession(mutationError)) throw mutationError;
      const message = getApiErrorMessage(mutationError, "Could not change the Kaggle account.");
      toast.error(message);
      await loadData(user.id);
      setError(message);
      throw mutationError;
    } finally {
      mutationLock.current = false;
      setBusy(false);
    }
  }

  const accountKey = account ? `${account.id}:${account.handle}` : null;
  useEffect(() => {
    if (!accountKey || !run || !activeStatuses.includes(run.status) || pollStopped || authLoading || !user) return;
    const version = generation.current;
    const expectedRun = run.run_id;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      if (cancelled || version !== generation.current || identity.current !== accountKey) return;
      if (document.hidden) { setRun((current) => current ? { ...current } : current); return; }
      if (++pollCount.current > 120) { setPollStopped(true); setPollError("Collection is taking longer than expected. Reload this page to check again."); return; }
      try {
        const next = await getKaggleSyncStatus();
        if (cancelled || version !== generation.current || identity.current !== accountKey) return;
        if (next.run_id !== expectedRun) { setPollStopped(true); setPollError("A newer collection run was found. Reload this page to see its status."); return; }
        pollFailures.current = 0;
        setRun(next);
        if (next.status === "succeeded") {
          const fresh = await getKaggleOverview();
          if (!cancelled && version === generation.current && identity.current === accountKey) setOverview(fresh);
        }
      } catch (statusError) {
        if (cancelled || version !== generation.current || identity.current !== accountKey) return;
        if (handleExpiredSession(statusError)) return;
        if (++pollFailures.current >= 3) { setPollStopped(true); setPollError("Could not check collection status. Reload this page to try again."); }
        else setRun((current) => current ? { ...current } : current);
      }
    }, 5000);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [accountKey, run, pollStopped, authLoading, user, handleExpiredSession]);

  async function handleSync() {
    if (!account || !capabilities?.can_request_sync || syncLock.current || (run && activeStatuses.includes(run.status))) return;
    syncLock.current = true;
    setSyncing(true);
    setPollError(null);
    const version = generation.current;
    const key = accountKey;
    try {
      const response = await requestKaggleSync();
      if (version !== generation.current || identity.current !== key) return;
      pollCount.current = 0;
      pollFailures.current = 0;
      setPollStopped(false);
      setRun({ run_id: response.run_id, username: response.username, status: response.status, queued_at: response.queued_at });
      toast.info(response.deduplicated ? "An existing Kaggle collection run is still active." : "Kaggle collection was queued.");
    } catch (syncError) {
      if (version !== generation.current || identity.current !== key) return;
      if (handleExpiredSession(syncError)) return;
      const message = syncErrorMessage(syncError);
      setPollError(message);
      toast.error(message);
    } finally {
      if (version === generation.current) {
        syncLock.current = false;
        setSyncing(false);
      }
    }
  }

  async function refreshManualStatistics() {
    if (!accountKey || accountKey !== identity.current) return;
    const version = generation.current;
    const fresh = await getKaggleOverview();
    if (version === generation.current && accountKey === identity.current) setOverview(fresh);
  }

  function openEditor() {
    focusManualEditor.current = true;
    setTab("kaggle");
  }

  useEffect(() => {
    if (tab !== "kaggle" || !focusManualEditor.current) return;
    focusManualEditor.current = false;
    document.getElementById("manual-kaggle-heading")?.focus();
  }, [tab]);

  if (authLoading || !user || loadedOwnerId !== user.id) {
    return (
      <Shell>
        <Header tab={tab} setTab={setTab} />
        <div className="mt-5 sm:mt-7"><LoadingRankings /></div>
      </Shell>
    );
  }

  const accountPanel = (
    <KaggleAccountPanel
      account={account}
      lastSuccessfulAt={overview?.last_successful_at ?? null}
      busy={busy}
      onConnect={(handle) => mutateAccount(async () => {
        await connectPlatformAccount({ platform: "kaggle", handle });
      }, "Kaggle account linked. Add your rankings in the Kaggle tab.")}
      onChange={(handle) => mutateAccount(async () => {
        if (account) await updatePlatformAccount(account.id, handle);
      }, "Kaggle username updated.")}
      onDisconnect={async () => {
        if (!account || !window.confirm(`Disconnect Kaggle account @${account.handle}?`)) return;
        await mutateAccount(async () => { await deletePlatformAccount(account.id); }, "Kaggle account disconnected.");
      }}
    />
  );

  return (
    <Shell>
      <Header tab={tab} setTab={setTab} />
      <div className="mt-5 min-w-0 sm:mt-7">
        {error ? (
          <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 border-l-2 border-rose-800 bg-rose-50/60 px-3 py-2.5 text-sm text-rose-900 sm:px-4">
            <p>{error}{overview ? " Showing the last loaded statistics." : ""}</p>
            <button type="button" onClick={() => void loadData(user.id)} disabled={loading} className={actionClass}>
              <RefreshCw aria-hidden="true" className="size-3.5" />
              Retry
            </button>
          </div>
        ) : null}
        {overview?.collection_status === "failed" ? (
          <p className="mb-5 border-l-2 border-amber-700 bg-amber-50 px-3 py-2.5 text-sm text-amber-900">The latest collection attempt failed. Showing the last available statistics.</p>
        ) : null}

        {loading && !account && !error ? <LoadingRankings /> : account ? (
          <div className="grid min-w-0 items-start gap-8 xl:grid-cols-[minmax(0,1fr)_16.5rem]">
            <div className="min-w-0">
              <div id="datathon-panel-overview" role="tabpanel" aria-labelledby="datathon-tab-overview" aria-busy={loading} hidden={tab !== "overview"} tabIndex={0} className="min-w-0">
                {overview ? <KaggleStandings overview={overview} onEdit={openEditor} /> : loading ? <LoadingRankings /> : (
                  <p className="border-y border-sidebar-rule bg-[#f5f5ef] px-4 py-5 text-sm text-sidebar-muted">Kaggle ranking data is unavailable.</p>
                )}
              </div>
              <div id="datathon-panel-kaggle" role="tabpanel" aria-labelledby="datathon-tab-kaggle" aria-busy={loading} hidden={tab !== "kaggle"} tabIndex={0} className="min-w-0 space-y-7">
                {overview ? (
                  <>
                    <KaggleRankingTracks overview={overview} />
                    <KaggleManualEditor key={accountKey} overview={overview} onChanged={refreshManualStatistics} />
                  </>
                ) : loading ? <LoadingRankings /> : (
                  <p className="border-y border-sidebar-rule bg-[#f5f5ef] px-4 py-5 text-sm text-sidebar-muted">Kaggle ranking data is unavailable.</p>
                )}
              </div>
            </div>
            <aside aria-label="Kaggle account and collection" className="min-w-0 space-y-6">
              {accountPanel}
              {tab === "kaggle" && capabilities?.can_request_sync ? (
                <KaggleRunPanel capabilities={capabilities} run={run} account={account} syncing={syncing} pollError={pollError} onSync={() => void handleSync()} />
              ) : null}
            </aside>
          </div>
        ) : (
          <div id={`datathon-panel-${tab}`} role="tabpanel" aria-labelledby={`datathon-tab-${tab}`} tabIndex={0} className="max-w-2xl">
            {accountPanel}
          </div>
        )}
      </div>
    </Shell>
  );
}
