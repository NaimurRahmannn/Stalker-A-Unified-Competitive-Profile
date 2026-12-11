import Image from "next/image";
import { useId } from "react";
import { formatRelativeTime } from "@/lib/utils";
import { competitivePlatforms } from "../platforms";
import type { CompetitiveActivity } from "../types";

const deltaFormat = new Intl.NumberFormat("en", { signDisplay: "exceptZero" });

function verdictLabel(verdict: string | null) {
  if (!verdict) return null;
  if (verdict === "OK" || verdict === "AC") return "Accepted";
  return verdict.replaceAll("_", " ");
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

  return (
    <section aria-labelledby={headingId} className="min-w-0">
      <h2 id={headingId} className="mb-3 text-lg font-semibold tracking-tight">{title}</h2>
      {activity.length ? (
        <ol role="list" className="divide-y divide-sidebar-rule border-y border-sidebar-rule">
          {activity.map((item) => {
            const platform = competitivePlatforms[item.platform];
            const outcome = item.ratingChange === null
              ? verdictLabel(item.verdict) ?? (item.type === "contest" ? "Contest" : null)
              : `${deltaFormat.format(item.ratingChange)} rating`;
            const negative = item.ratingChange === null ? item.accepted === false : item.ratingChange < 0;
            const positive = item.ratingChange === null ? item.accepted === true : item.ratingChange > 0;
            const outcomeStyle = outcome === "Accepted"
              ? "font-semibold text-emerald-700"
              : `font-medium ${negative ? "text-rose-800" : positive ? "text-[#44582a]" : "text-sidebar-muted"}`;

            return (
              <li key={item.id} className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 py-3">
                <h3 className="min-w-0 text-sm font-semibold leading-5 [overflow-wrap:anywhere]">{item.title}</h3>
                <time dateTime={item.occurredAt} className="mt-0.5 text-right font-mono text-[10px] leading-4 text-sidebar-muted">{formatRelativeTime(item.occurredAt)}</time>
                <div className="col-span-full flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-0.5 text-xs leading-5 text-sidebar-muted">
                  {showPlatform ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Image src={platform.logo} alt="" width={14} height={14} className="size-3.5 shrink-0 object-contain" />
                      {platform.name}
                    </span>
                  ) : null}
                  {outcome ? <span className={outcomeStyle}>{outcome}</span> : null}
                  {item.subtitle ? <span className="[overflow-wrap:anywhere]">{item.subtitle}</span> : null}
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="border-y border-sidebar-rule bg-[#f5f5ef] px-3 py-5 text-sm text-sidebar-muted">No recent activity to show.</p>
      )}
    </section>
  );
}
