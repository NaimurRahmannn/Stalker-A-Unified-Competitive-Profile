import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Fragment } from "react";
import type { DashboardActivityDay, DashboardActivityStreak } from "../api";

const weekdayLabels = ["Mon", "", "Wed", "", "Fri", "", "Sun"];
const calendarWeeks = 12;
const emptyCell = "bg-slate-100";
const submissionLevels = [
  { maximum: 0, color: "bg-[#dedbe8]" },
  { maximum: 1, color: "bg-[#9be9a8]" },
  { maximum: 3, color: "bg-[#40c463]" },
  { maximum: 7, color: "bg-[#30a14e]" },
  { maximum: Infinity, color: "bg-[#216e39]" },
];
const sourceNames = { codeforces: "Codeforces", atcoder: "AtCoder", leetcode: "LeetCode" };
const dayFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });
const monthFormat = new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" });
const numberFormat = new Intl.NumberFormat("en");

/** The month name above the first week that starts in it, as on Codeforces. */
function monthLabel(days: DashboardActivityDay[] | undefined, week: number) {
  const date = days?.[week * weekdayLabels.length]?.date;
  if (!date) return null;
  const previous = days?.[(week - 1) * weekdayLabels.length]?.date;
  return previous?.slice(0, 7) === date.slice(0, 7) ? null : monthFormat.format(new Date(`${date}T00:00:00Z`));
}

function CalendarCell({ day, asOf }: { day?: DashboardActivityDay; asOf?: string }) {
  const base = "aspect-square min-w-0 rounded-[2px]";
  if (!day) {
    return <span aria-hidden="true" className={`${base} ${emptyCell}`} />;
  }

  const { date, count } = day;
  const isFuture = asOf !== undefined && date > asOf;
  const dayLabel = dayFormat.format(new Date(`${date}T00:00:00Z`));
  const countLabel = isFuture
    ? "future date"
    : count === null ? "activity unavailable" : `${numberFormat.format(count)} recorded accepted ${count === 1 ? "submission" : "submissions"}`;
  const label = `${dayLabel}: ${countLabel}`;
  const color = isFuture
    ? "bg-transparent"
    : count === null ? emptyCell : submissionLevels.find(({ maximum }) => count <= maximum)?.color ?? emptyCell;

  return (
    <time dateTime={date} title={label} className={`${base} ${color}`}>
      <span className="sr-only">{label}</span>
    </time>
  );
}

function StreakDays({ label, days, partial }: { label: string; days: number | null; partial: boolean }) {
  return (
    <div className="flex min-w-0 flex-col-reverse justify-end px-5 py-4">
      <dt className="text-[13px] leading-5 text-slate-600">{label}</dt>
      <dd className="font-display text-2xl font-medium leading-8 tracking-[-0.03em] text-slate-950">
        {days === null ? (
          <>
            <span aria-hidden="true">—</span>
            <span className="sr-only">Unavailable</span>
          </>
        ) : (
          <>
            {partial && days > 0 ? (
              <>
                <span aria-hidden="true">≥</span>
                <span className="sr-only">At least </span>
              </>
            ) : null}
            {numberFormat.format(days)}
            <span className="font-display">{days === 1 ? " day" : " days"}</span>
          </>
        )}
      </dd>
    </div>
  );
}

export function StreakSummary({ streak }: { streak?: DashboardActivityStreak }) {
  const hasActivityData = streak?.days.some(({ count }) => count !== null);
  const partial = streak?.status === "partial";
  const needsSync = Boolean(streak && streak.status !== "ready");

  return (
    <section aria-labelledby="streak-summary-heading" className="min-w-0">
      <h2 id="streak-summary-heading" className="mb-3 font-display text-xl font-semibold tracking-[-0.02em] text-slate-950">Streak summary</h2>
      <div className="overflow-hidden rounded-xl border border-card-rule bg-white">
      <figure className="px-5 py-5">
        <figcaption className="text-sm font-semibold text-slate-950">12-week activity calendar</figcaption>
        {streak?.sources.length ? (
          <p className="mt-1 text-[13px] leading-5 text-slate-600">
            {streak.sources.map((source) => sourceNames[source]).join(", ")} · {streak.timezone}
          </p>
        ) : null}
        <div className="mt-4 grid max-w-80 grid-flow-col grid-cols-[1.75rem_repeat(12,minmax(0,1fr))] grid-rows-[1.125rem_repeat(7,auto)] items-center gap-[3px]">
          <span aria-hidden="true" />
          {weekdayLabels.map((label, day) => (
            <span key={day} aria-hidden="true" className="text-[11px] leading-none text-slate-500">{label}</span>
          ))}
          {Array.from({ length: calendarWeeks }, (_, week) => (
            <Fragment key={week}>
              <span aria-hidden="true" className="min-w-0 self-start overflow-visible whitespace-nowrap text-[11px] leading-none text-slate-500">
                {monthLabel(streak?.days, week)}
              </span>
              {weekdayLabels.map((_, weekday) => (
                <CalendarCell key={weekday} day={streak?.days[week * weekdayLabels.length + weekday]} asOf={streak?.as_of} />
              ))}
            </Fragment>
          ))}
        </div>
        {hasActivityData ? (
          <p className="mt-3 flex flex-wrap items-center gap-[3px] text-xs leading-5 text-slate-600">
            <span className="mr-1">Fewer</span>
            {submissionLevels.map(({ maximum, color }) => (
              <span key={maximum} aria-hidden="true" className={`size-2.5 rounded-[2px] ${color}`} />
            ))}
            <span className="ml-1">more<span className="sr-only"> accepted submissions</span></span>
          </p>
        ) : (
          <p className="mt-2 text-xs leading-5 text-slate-600">
            Daily activity data is unavailable.
            {streak?.status === "unavailable" ? " Connect and sync Codeforces, AtCoder, or LeetCode to start tracking." : null}
          </p>
        )}
        {partial ? (
          <p className="mt-2 text-xs leading-5 text-slate-600">Submission history is incomplete.</p>
        ) : null}
      </figure>
      <dl className="grid grid-cols-2 divide-x divide-slate-200 border-t border-slate-200">
        <StreakDays label="Current streak" days={streak?.current_streak ?? null} partial={partial} />
        <StreakDays label="Longest streak" days={streak?.longest_streak ?? null} partial={partial} />
      </dl>
      <div className="border-t border-slate-200 bg-panel px-5 py-1">
        <Link
          href={needsSync ? "/platforms" : "/competitive-programming"}
          className="inline-flex min-h-10 items-center gap-2 rounded-sm text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {needsSync ? "Connect or sync platforms" : "View programming activity"}
          <ArrowRight aria-hidden="true" className="size-3.5 shrink-0" />
        </Link>
      </div>
      </div>
    </section>
  );
}
