import { formatRelativeTime } from "@/lib/utils";
import type { LeetCodeAnalyticsSync } from "../types";
import { ProviderFacts } from "./provider-results";

function statusLabel(sync: LeetCodeAnalyticsSync) {
  if (sync.status === "running") return "Syncing";
  if (sync.status === "pending") return "Queued";
  if (sync.using_cached_data) return "Cached";
  if (sync.status === "success") return "Up to date";
  return "Refresh failed";
}

export function LeetCodeSyncHealth({ sync }: { sync: LeetCodeAnalyticsSync | null }) {
  if (!sync || sync.status === "never_synced") return null;

  const failed = sync.status === "failed";
  const running = sync.status === "running" || sync.status === "pending";
  const title = failed
    ? "LeetCode data could not be refreshed"
    : running
      ? "LeetCode sync is in progress"
      : sync.using_cached_data
        ? "LeetCode is showing cached data"
        : "LeetCode data is up to date";
  const items = [
    { label: "Status", value: statusLabel(sync) },
    { label: "Last successful sync", value: sync.successful_at ? formatRelativeTime(sync.successful_at) : "Never" },
  ];

  return (
    <section aria-live="polite" className="grid min-w-0 gap-3 border-l-2 border-sidebar-rule bg-[#f5f5ef] px-4 py-3 sm:grid-cols-2 sm:items-start sm:gap-5">
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        {failed && sync.using_cached_data ? <p className="mt-1 text-xs leading-5 text-sidebar-muted">Previously synced data is shown where available.</p> : null}
        {sync.error_code ? <p className="mt-1 text-xs text-sidebar-muted">Provider error <code className="[overflow-wrap:anywhere]">{sync.error_code}</code></p> : null}
      </div>
      <ProviderFacts items={items} />
    </section>
  );
}
