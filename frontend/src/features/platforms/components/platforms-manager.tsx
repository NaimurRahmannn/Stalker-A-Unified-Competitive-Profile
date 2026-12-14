"use client";

import { useCallback, useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Plus, X } from "lucide-react";
import {
  connectPlatformAccount,
  deletePlatformAccount,
  listPlatformAccounts,
  syncPlatformAccount,
} from "@/features/platforms/api";
import { connectablePlatforms, type ConnectPlatformFormValues } from "@/features/platforms/schemas";
import type { PlatformAccount } from "@/features/platforms/types";
import { useAuth } from "@/hooks/use-auth";
import { formatPlatformName, getApiErrorMessage } from "@/lib/utils";
import { ConnectPlatformForm } from "./connect-platform-form";
import { PlatformAccountCard } from "./platform-account-card";

const supportedPlatforms = new Set<string>(connectablePlatforms);

export function PlatformsManager() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useAuth();
  const [accounts, setAccounts] = useState<PlatformAccount[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [connectOpen, setConnectOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pending = isAuthLoading || !user || isLoading;
  const availablePlatforms = connectablePlatforms.filter((platform) => !accounts.some((account) => account.platform === platform));
  const firstConnection = !error && accounts.length === 0;
  const showConnect = !pending && availablePlatforms.length > 0 && (connectOpen || firstConnection);

  const applyAccounts = useCallback(async () => {
    if (!user) {
      setAccounts([]);
      setError(null);
      setIsLoading(false);
      return;
    }

    try {
      const data = await listPlatformAccounts();
      setAccounts(data.filter((account) => supportedPlatforms.has(account.platform)));
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load your platforms."));
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (isAuthLoading) {
      return;
    }

    if (!user) {
      router.replace("/login");
      return;
    }

    let cancelled = false;

    void (async () => {
      setIsLoading(true);

      try {
        const data = await listPlatformAccounts();
        if (cancelled) return;
        setAccounts(data.filter((account) => supportedPlatforms.has(account.platform)));
        setError(null);
      } catch (err) {
        if (cancelled) return;
        setError(getApiErrorMessage(err, "Failed to load your platforms."));
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isAuthLoading, router, user]);

  useEffect(() => {
    if (connectOpen && showConnect) document.getElementById("platform")?.focus();
  }, [connectOpen, showConnect]);

  const reloadAccounts = useCallback(() => {
    if (!user) {
      router.replace("/login");
      return;
    }

    setIsLoading(true);
    setError(null);
    void applyAccounts();
  }, [applyAccounts, router, user]);

  const handleConnect = useCallback(
    async (values: ConnectPlatformFormValues): Promise<boolean> => {
      if (isAuthLoading) {
        return false;
      }

      if (!user) {
        toast.error("Please sign in to connect a platform.");
        router.replace("/login");
        return false;
      }

      try {
        const account = await connectPlatformAccount({
          platform: values.platform,
          handle: values.handle,
        });

        setAccounts((prev) => [account, ...prev]);
        setConnectOpen(false);
        document.getElementById("connected-accounts-heading")?.focus();
        toast.success(account.platform === "ctftime"
          ? `Added CTFtime team #${account.handle}. Sync to load rankings.`
          : account.platform === "kaggle"
            ? `Linked Kaggle profile @${account.handle}. Automatic sync is unavailable.`
            : `Connected @${account.handle} on ${formatPlatformName(account.platform)}.`);

        return true;
      } catch (err) {
        toast.error(getApiErrorMessage(err, "Could not connect that handle."));

        return false;
      }
    },
    [isAuthLoading, router, user],
  );

  const handleSync = useCallback(async (id: number) => {
    if (!user) {
      toast.error("Please sign in to sync a platform.");
      router.replace("/login");
      return;
    }

    try {
      const updated = await syncPlatformAccount(id);
      setAccounts((prev) =>
        prev.map((account) => (account.id === id ? updated : account)),
      );
      if (updated.platform === "atcoder") {
        if (updated.status === "partial") {
          toast.warning(
            "AtCoder partially updated. Cached data is still being shown for one source.",
          );
        } else if (
          updated.sources &&
          Object.values(updated.sources).every(
            (source) => source.status === "skipped_fresh",
          )
        ) {
          toast.info("Your AtCoder data is already fresh.");
        } else {
          toast.success("AtCoder analytics updated.");
        }
      } else if (updated.platform === "leetcode") {
        toast.success("LeetCode analytics updated.");
      } else if (updated.platform === "ctftime") {
        toast.success("CTFtime team rankings updated.");
      } else {
        toast.success("Codeforces analytics updated.");
      }
    } catch (err) {
      toast.error(
        getApiErrorMessage(err, "Could not sync account. Please try again."),
      );

      if (isAxiosError(err)) void applyAccounts();
    }
  }, [applyAccounts, router, user]);

  const handleDelete = useCallback(async (id: number) => {
    if (!user) {
      toast.error("Please sign in to remove a platform.");
      router.replace("/login");
      return;
    }

    try {
      await deletePlatformAccount(id);
      setAccounts((prev) => prev.filter((account) => account.id !== id));
      toast.success("Platform removed.");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Could not remove that platform."));
    }
  }, [router, user]);

  function toggleConnectionForm() {
    if (firstConnection) {
      document.getElementById("platform")?.focus();
      return;
    }
    setConnectOpen((open) => !open);
  }

  return (
    <div className="min-w-0">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b-2 border-sidebar-ink pb-4 sm:mb-7 sm:pb-5">
        <h1 className="text-[2rem] font-semibold leading-none tracking-[-0.045em] sm:text-[2.75rem] lg:text-5xl">Platforms</h1>
        <button
          type="button"
          onClick={toggleConnectionForm}
          disabled={pending || availablePlatforms.length === 0}
          aria-controls="platform-connection"
          aria-expanded={firstConnection ? undefined : showConnect}
          title={availablePlatforms.length === 0 ? "All supported platforms are linked" : undefined}
          className="inline-flex min-h-10 items-center gap-2 rounded-sm bg-sidebar-ink px-3 text-xs font-semibold text-white hover:enabled:bg-[#3c4234] sm:text-sm"
        >
          {connectOpen && !firstConnection ? <X aria-hidden="true" className="size-4" /> : <Plus aria-hidden="true" className="size-4" />}
          {connectOpen && !firstConnection ? "Close form" : "Connect platform"}
        </button>
      </header>

      <div id="platform-connection" hidden={!showConnect} className="mb-6 sm:mb-7">
        {showConnect ? <ConnectPlatformForm availablePlatforms={availablePlatforms} onConnect={handleConnect} /> : null}
      </div>

      <section aria-labelledby="connected-accounts-heading" className="min-w-0">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 id="connected-accounts-heading" tabIndex={-1} className="text-lg font-semibold tracking-tight">Connected accounts</h2>
          {!pending && (!error || accounts.length > 0) ? <span className="font-mono text-[11px] tabular-nums text-sidebar-muted">{accounts.length} linked</span> : null}
        </div>

        {pending ? (
          <p role="status" className="flex items-center gap-2 border-y border-sidebar-rule bg-[#f5f5ef] px-4 py-5 text-sm text-sidebar-muted">
            <Loader2 aria-hidden="true" className="size-4 animate-spin" />
            Loading your platforms…
          </p>
        ) : (
          <>
            {error ? (
              <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 border-l-2 border-rose-800 bg-rose-50/60 px-3 py-2.5 text-sm text-rose-900 sm:px-4">
                <p>{error}</p>
                <button type="button" onClick={reloadAccounts} className="inline-flex min-h-9 items-center rounded-sm border border-rose-200 bg-white px-3 text-xs font-semibold hover:border-rose-800">
                  Try again
                </button>
              </div>
            ) : null}
            {accounts.length > 0 ? (
              <div className="divide-y divide-sidebar-rule border-y border-sidebar-rule">
                {accounts.map((account) => (
                  <PlatformAccountCard
                    key={`${account.id}-${account.sync_cooldown_seconds}`}
                    account={account}
                    onSync={handleSync}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            ) : !error ? (
              <p className="border-y border-sidebar-rule bg-[#f5f5ef] px-4 py-5 text-sm text-sidebar-muted">No platforms connected yet.</p>
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}
