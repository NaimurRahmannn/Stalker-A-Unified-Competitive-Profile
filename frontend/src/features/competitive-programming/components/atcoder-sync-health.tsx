import { formatRelativeTime } from "@/lib/utils";
import type { AtCoderSyncState } from "../types";
import { ProviderFacts } from "./provider-results";

function sourceLabel(status: AtCoderSyncState["rating"]["status"], cached: boolean) {
  if (status === "success") return "Up to date";
  if (status === "skipped_fresh") return "Already fresh";
  if (cached) return "Cached";
  if (status === "never") return "Not synced";
  if (status === "disabled") return "Unavailable";
  return "Refresh failed";
}

export function AtCoderSyncHealth({ sync }: { sync: AtCoderSyncState | null }) {
  if (!sync || sync.status === "never_synced") return null;

  const progress = sync.submissions.progress;
  const incomplete = !progress.stats_complete;
  const blocked = progress.status === "blocked" || progress.error_code === "saturated_timestamp_boundary";
  const refreshFailed = sync.status === "partial" || sync.status === "failed";
  const title = blocked
    ? "Historical indexing needs attention"
    : refreshFailed
      ? "AtCoder data could not be fully refreshed"
      : incomplete
        ? "Historical indexing is in progress"
        : "AtCoder data is up to date";
  const detail = blocked
    ? "Some older submissions could not be indexed automatically. Synced data is still available."
    : refreshFailed
      ? "Previously synced data is shown where available."
      : incomplete
        ? "A plus sign marks totals based on partial history."
        : null;
  const sources = [
    { label: "Rating", source: sync.rating },
    { label: "Submissions", source: sync.submissions },
  ].map(({ label, source }) => ({
    label,
    value: sourceLabel(source.status, source.using_cached_data),
    note: source.updated_at ? formatRelativeTime(source.updated_at) : undefined,
  }));

  return (
    <section aria-live="polite" className="grid min-w-0 gap-3 border-l-2 border-sidebar-rule bg-[#f5f5ef] px-4 py-3 sm:grid-cols-2 sm:items-start sm:gap-5">
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        {detail ? <p className="mt-1 text-xs leading-5 text-sidebar-muted">{detail}</p> : null}
      </div>
      <ProviderFacts items={sources} />
    </section>
  );
}
