import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { DashboardActivityDay, DashboardActivityStreak } from "../api";

const weekdayLabels = ["Mon", "", "Wed", "", "Fri", "", "Sun"];
const calendarDays = 12 * weekdayLabels.length;
const emptyCell = "border-dashed border-slate-300 bg-slate-50";
const submissionLevels = [
  { maximum: 0, color: "border-[#e4e7e8] bg-[#edf0f2]" },
  { maximum: 1, color: "border-[#b4e8c9] bg-[#beefd0]" },
  { maximum: 3, color: "border-[#6ed098] bg-[#73d99d]" },
  { maximum: 7, color: "border-[#24ac64] bg-[#26b96a]" },
  { maximum: Infinity, color: "border-[#087c46] bg-[#087c46]" },
];
const sourceNames = { codeforces: "Codeforces", atcoder: "AtCoder", leetcode: "LeetCode" };
const dayFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });
const numberFormat = new Intl.NumberFormat("en");

function CalendarCell({ day, asOf }: { day?: DashboardActivityDay; asOf?: string }) {
  const base = "aspect-square min-w-0 rounded-[2px] border";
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
    ? "border-transparent"
    : count === null ? emptyCell : submissionLevels.find(({ maximum }) => count <= maximum)?.color ?? emptyCell;

  return (
    <time dateTime={date} title={label} className={`${base} ${color}`}>
      <span className="sr-only">{label}</span>
    </time>
  );
}

function StreakDays({ label, days, partial }: { label: string; days: number | null; partial: boolean }) {
  return (
    <div className="min-w-0 px-5 py-4">
      <dt className="text-xs font-medium leading-5 text-slate-600">{label}</dt>
      <dd className="mt-1 font-display text-2xl font-medium leading-8 tracking-[-0.03em] text-slate-950">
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
            <span className="font-sans text-xs text-slate-600">{days === 1 ? " day" : " days"}</span>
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
        <div className="mt-4 grid grid-flow-col grid-cols-[1.75rem_repeat(12,minmax(0,1fr))] grid-rows-7 items-center gap-1">
          {weekdayLabels.map((label, day) => (
            <span key={day} aria-hidden="true" className="font-mono text-[10px] leading-none text-slate-600">{label}</span>
          ))}
          {Array.from({ length: calendarDays }, (_, day) => (
            <CalendarCell key={day} day={streak?.days[day]} asOf={streak?.as_of} />
          ))}
        </div>
        {hasActivityData ? (
          <p className="mt-3 flex flex-wrap items-center gap-1.5 text-xs leading-5 text-slate-600">
            <span>Fewer</span>
            {submissionLevels.map(({ maximum, color }) => (
              <span key={maximum} aria-hidden="true" className={`size-2.5 rounded-[2px] border ${color}`} />
            ))}
            <span>more accepted submissions</span>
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
