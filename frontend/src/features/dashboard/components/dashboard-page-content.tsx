"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { AlertCircle } from "lucide-react";
import { PageBody } from "@/components/layout/dashboard-shell";
import { getDashboard, type DashboardResponse } from "@/features/dashboard/api";
import { buildDashboardViewModel } from "@/features/dashboard/view-model";
import { getApiErrorMessage } from "@/lib/utils";
import { ConnectedPlatformsSection, ConnectedPlatformsSkeleton } from "./connected-platforms-section";
import { DashboardTopHeader } from "./dashboard-top-header";
import { RightWidgetsPanel } from "./right-widgets-panel";
import { TechnicalJourneySection, TechnicalJourneySkeleton } from "./technical-journey-section";

/** Results on the left, contests and streak in a right-hand column that moves below on narrower screens. */
function DashboardColumns({ children, aside }: { children: ReactNode; aside: ReactNode }) {
  return (
    <div className="grid min-w-0 grid-cols-1 items-start gap-8 xl:grid-cols-[minmax(0,1fr)_18.5rem] xl:gap-x-6 2xl:grid-cols-[minmax(0,1fr)_22rem] 2xl:gap-x-8">
      <div className="min-w-0 space-y-8">{children}</div>
      <aside aria-label="Contests and streak" className="min-w-0">{aside}</aside>
    </div>
  );
}

function DashboardLoadingState() {
  return (
    <>
      <DashboardTopHeader loading />
      <PageBody wide>
        <DashboardColumns
          aside={
            <div aria-hidden="true" className="grid gap-8 motion-safe:animate-pulse md:grid-cols-2 xl:grid-cols-1">
              {Array.from({ length: 2 }, (_, index) => (
                <div key={index}>
                  <div className="h-6 w-52 rounded bg-slate-200" />
                  <div className="mt-4 h-96 rounded-xl border border-card-rule bg-panel" />
                </div>
              ))}
            </div>
          }
        >
          <TechnicalJourneySkeleton />
          <ConnectedPlatformsSkeleton />
        </DashboardColumns>
      </PageBody>
    </>
  );
}

function DashboardErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="rounded-xl border border-red-100 bg-red-50/70 px-5 py-12 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-white text-red-600">
        <AlertCircle className="size-6" />
      </span>
      <p className="mt-4 text-sm font-semibold text-red-700">
        Could not load dashboard data
      </p>
      <p className="mx-auto mt-2 max-w-md text-xs font-medium leading-5 text-red-600">
        {message}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex h-10 items-center justify-center rounded-xl border border-red-200 bg-white px-4 text-[13px] font-semibold text-red-700 shadow-sm transition hover:bg-red-50"
      >
        Try again
      </button>
    </div>
  );
}

function RefreshErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="mb-4 flex flex-col gap-3 rounded-xl border border-red-100 bg-red-50/70 px-4 py-3 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between">
      <span className="font-medium">{message}</span>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex h-9 shrink-0 items-center justify-center rounded-xl border border-red-200 bg-white px-3 text-xs font-semibold text-red-700 transition hover:bg-red-50"
      >
        Retry
      </button>
    </div>
  );
}

export function DashboardPageContent() {
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [requestVersion, setRequestVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const data = await getDashboard();

        if (cancelled) {
          return;
        }

        setDashboard(data);
      } catch (err) {
        if (cancelled) {
          return;
        }

        setError(getApiErrorMessage(err, "Failed to load your dashboard."));
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [requestVersion]);

  const retry = () => {
    setIsLoading(true);
    setError(null);
    setRequestVersion((version) => version + 1);
  };

  const viewModel = useMemo(
    () => (dashboard ? buildDashboardViewModel(dashboard) : null),
    [dashboard],
  );

  return (
    <>
      {!viewModel && isLoading ? (
        <DashboardLoadingState />
      ) : !viewModel && error ? (
        <>
          <DashboardTopHeader />
          <PageBody wide>
            <DashboardErrorState message={error} onRetry={retry} />
          </PageBody>
        </>
      ) : viewModel ? (
        <>
          <DashboardTopHeader username={viewModel.username} />
          <PageBody wide>
            {error ? <RefreshErrorBanner message={error} onRetry={retry} /> : null}
            <DashboardColumns aside={<RightWidgetsPanel streak={dashboard?.activity_streak} />}>
              <TechnicalJourneySection items={viewModel.journeyItems} />
              <ConnectedPlatformsSection platforms={viewModel.connectedPlatforms} />
            </DashboardColumns>
          </PageBody>
        </>
      ) : null}
    </>
  );
}
