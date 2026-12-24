import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { LeetCodeRankBadge } from "@/features/competitive-programming/components/leetcode-rank-badge";
import { kaggleTierColorClass } from "@/features/datathons/tier-colors";
import { formatDashboardPlatformName, platformLogoSrc } from "../data";
import type { JourneyItem } from "../types";

function JourneySources({ item }: { item: JourneyItem }) {
  if (!item.platformMarks?.length && !item.platformLabel) return null;

  return (
    <ul aria-label="Sources" className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
      {item.platformMarks?.map((mark) => (
        <li key={mark} className="flex items-center gap-1.5">
          <Image src={platformLogoSrc[mark]} alt="" width={16} height={16} className="size-4 shrink-0 object-contain" />
          {formatDashboardPlatformName(mark)}
        </li>
      ))}
      {item.platformLabel ? <li>{item.platformLabel}</li> : null}
    </ul>
  );
}

function JourneyCard({ item }: { item: JourneyItem }) {
  const Icon = item.icon;
  const actionLabel = item.actionLabel ?? "View Details";

  return (
    <article className="flex min-w-0 flex-col bg-white">
      <div className="flex-1 px-5 pb-4 pt-5 sm:px-6">
        <h3 className="flex items-start gap-2 font-display text-lg font-semibold leading-6 tracking-[-0.01em] text-slate-950">
          <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
          {item.title}
        </h3>
        <JourneySources item={item} />

        <dl className="mt-5">
          <dt className="text-sm font-medium leading-5 text-slate-700">{item.label}</dt>
          <dd className={`mt-1 break-words font-display font-medium leading-tight tracking-[-0.03em] ${item.valueColor ?? "text-slate-950"} ${item.isPlaceholder ? "text-xl" : "text-[2.5rem]"}`}>
            {item.value}
          </dd>
        </dl>
        {item.note ? <p className="mt-2 break-words text-sm leading-5 text-slate-600">{item.note}</p> : null}

        {item.stats.length ? (
          <dl className="mt-4 divide-y divide-slate-200 border-t border-slate-200">
            {item.stats.map((stat) => (
              <div key={stat.label} className="flex items-baseline justify-between gap-3 py-2.5 text-sm leading-5">
                <dt className="min-w-0 break-words text-slate-600">
                  {stat.label}
                  {stat.tier ? <> (<span className={`font-semibold ${kaggleTierColorClass(stat.tier) ?? ""}`}>{stat.tier}</span>)</> : null}
                </dt>
                <dd className={`max-w-[55%] shrink-0 break-words text-right font-mono tabular-nums ${stat.color ? `font-semibold capitalize ${stat.color}` : "text-slate-900"}`}>
                  {stat.leetcodeRank ? <LeetCodeRankBadge rank={stat.leetcodeRank} /> : stat.value}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>

      {item.actionHref ? (
        <div className="border-t border-slate-200 bg-panel px-5 sm:px-6">
          {item.isActionDisabled ? (
            <span aria-disabled="true" className="inline-flex min-h-11 items-center text-sm text-slate-500">{actionLabel}</span>
          ) : (
            <Link
              href={item.actionHref}
              className="inline-flex min-h-12 items-center gap-2 rounded-sm text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {actionLabel}
              {actionLabel === "View Details" ? <span className="sr-only"> for {item.title}</span> : null}
              <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
            </Link>
          )}
        </div>
      ) : null}
    </article>
  );
}

function JourneyBoard({ children, loading = false }: { children: ReactNode; loading?: boolean }) {
  return (
    <section aria-labelledby="technical-journey-heading" aria-busy={loading || undefined} className="@container">
      <h2 id="technical-journey-heading" className="mb-3 font-display text-xl font-semibold tracking-[-0.02em] text-slate-950">Your technical journey</h2>
      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-card-rule bg-card-rule @min-[36rem]:grid-cols-2">
        {children}
      </div>
    </section>
  );
}

export function TechnicalJourneySection({ items }: { items: JourneyItem[] }) {
  return (
    <JourneyBoard>
      {items.map((item) => <JourneyCard key={item.title} item={item} />)}
    </JourneyBoard>
  );
}

export function TechnicalJourneySkeleton() {
  return (
    <JourneyBoard loading>
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} aria-hidden="true" className="bg-white">
          <div className="px-5 pb-4 pt-5 motion-safe:animate-pulse sm:px-6">
            <div className="h-5 w-36 rounded bg-slate-200" />
            <div className="mt-2 h-4 w-28 rounded bg-slate-100" />
            <div className="mt-5 h-4 w-32 rounded bg-slate-100" />
            <div className="mt-2 h-6 w-24 rounded bg-slate-200" />
          </div>
          <div className="flex h-11 items-center border-t border-slate-200 bg-panel px-5 sm:px-6">
            <div className="h-3 w-24 rounded bg-slate-200 motion-safe:animate-pulse" />
          </div>
        </div>
      ))}
    </JourneyBoard>
  );
}
