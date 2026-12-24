import Image from "next/image";
import { useId } from "react";
import { formatRelativeTime } from "@/lib/utils";
import { competitivePlatforms } from "../platforms";
import type { CompetitiveActivity } from "../types";

const deltaFormat = new Intl.NumberFormat("en", { signDisplay: "exceptZero" });

function verdictLabel(verdict: string | null) {
  if (!verdict) return null;
  if (verdict === "OK" || verdict === "AC") return "Accepted";
  if (!verdict.includes("_")) return verdict;
  const words = verdict.replaceAll("_", " ").toLowerCase();
  return words[0].toUpperCase() + words.slice(1);
}

export function CompetitiveActivityList({
  activity,
  title = "Recent activity",
  showPlatform = false,
}: {
  activity: CompetitiveActivity[];
  title?: string;
  showPlatform?: boolean;
}) {
  const headingId = useId();
  const columns = showPlatform
    ? "@min-[44rem]:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.3fr)_7rem]"
    : "@min-[44rem]:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1.6fr)_7rem]";

  return (
    <section aria-labelledby={headingId} className="@container min-w-0">
      <h2 id={headingId} className="mb-3 font-display text-xl font-semibold tracking-[-0.02em]">{title}</h2>
      {activity.length ? (
        <div className="overflow-hidden rounded-xl border border-card-rule bg-white">
          <div aria-hidden="true" className={`hidden gap-x-4 bg-panel-strong px-6 py-3 text-xs font-medium text-sidebar-muted @min-[44rem]:grid ${columns}`}>
            <span>Problem</span>
            {showPlatform ? <span>Platform</span> : null}
            <span>Verdict</span>
            <span>Details</span>
            <span className="text-right">Submitted</span>
          </div>
          <ol role="list" className="divide-y divide-sidebar-rule">
            {activity.map((item) => {
              const platform = competitivePlatforms[item.platform];
              const outcome = item.ratingChange === null
                ? verdictLabel(item.verdict) ?? (item.type === "contest" ? "Contest" : null)
                : `${deltaFormat.format(item.ratingChange)} rating`;
              const negative = item.ratingChange === null ? item.accepted === false : item.ratingChange < 0;
              const positive = item.ratingChange === null ? item.accepted === true : item.ratingChange > 0;
              const outcomeStyle = positive
                ? "bg-emerald-50 text-success"
                : negative ? "bg-rose-50 text-rose-800" : "bg-panel-strong text-sidebar-muted";

              return (
                <li key={item.id} className={`grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 px-4 py-3 @min-[44rem]:px-6 ${columns}`}>
                  <h3 className="min-w-0 text-sm font-semibold leading-5 [overflow-wrap:anywhere]">{item.title}</h3>
                  <time dateTime={item.occurredAt} className="text-right text-xs leading-5 text-sidebar-muted @min-[44rem]:order-last @min-[44rem]:text-sm">{formatRelativeTime(item.occurredAt)}</time>
                  <div className="col-span-full flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 text-xs leading-5 text-sidebar-muted @min-[44rem]:contents">
                    {showPlatform ? (
                      <span className="inline-flex items-center gap-1.5 @min-[44rem]:text-sm @min-[44rem]:text-sidebar-ink">
                        <Image src={platform.logo} alt="" width={16} height={16} className="size-4 shrink-0 object-contain" />
                        {platform.name}
                      </span>
                    ) : null}
                    <span className="empty:hidden @min-[44rem]:empty:block">
                      {outcome ? <span className={`inline-block rounded-md px-2.5 py-0.5 font-medium ${outcomeStyle}`}>{outcome}</span> : null}
                    </span>
                    <span className="font-mono [overflow-wrap:anywhere] empty:hidden @min-[44rem]:empty:block">{item.subtitle}</span>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      ) : (
        <p className="rounded-xl border border-card-rule bg-panel px-3 py-5 text-sm text-sidebar-muted">No recent activity to show.</p>
      )}
    </section>
  );
}
