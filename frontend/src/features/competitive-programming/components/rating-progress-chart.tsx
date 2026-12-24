import { useId, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { RatingChartPoint } from "../types";

const WIDTH = 520;
const HEIGHT = 205;
const PADDING = { top: 17, right: 22, bottom: 30, left: 46 };
const ratingFormat = new Intl.NumberFormat("en", { maximumFractionDigits: 0 });
const changeFormat = new Intl.NumberFormat("en", { maximumFractionDigits: 0, signDisplay: "exceptZero" });
const contestDateFormat = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" });
const shortDateFormat = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });
const longDateFormat = new Intl.DateTimeFormat(undefined, { month: "short", year: "2-digit" });

function formatChartDate(value: string, formatter: Intl.DateTimeFormat) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : formatter.format(date);
}

export function RatingProgressChart({ points: history, platformName }: { points: RatingChartPoint[]; platformName: string }) {
  const headingId = useId();
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  if (history.length === 0) {
    return (
      <section aria-labelledby={headingId} className="min-w-0">
        <h2 id={headingId} className="mb-3 font-display text-xl font-semibold tracking-[-0.02em]">Rating history</h2>
        <div className="rounded-xl border border-card-rule bg-panel px-4 py-6">
          <p className="text-sm font-semibold">No rating history available</p>
          <p className="mt-1 text-xs leading-5 text-sidebar-muted">Sync after a rated {platformName} contest to see your rating here.</p>
        </div>
      </section>
    );
  }

  const ratings = history.map(({ rating }) => rating);
  const rawMin = Math.min(...ratings);
  const rawMax = Math.max(...ratings);
  const range = Math.max(100, rawMax - rawMin);
  const minRating = Math.max(0, Math.floor((rawMin - range * 0.15) / 100) * 100);
  const maxRating = Math.ceil((rawMax + range * 0.15) / 100) * 100;
  const chartWidth = WIDTH - PADDING.left - PADDING.right;
  const baseline = HEIGHT - PADDING.bottom;
  const chartHeight = baseline - PADDING.top;
  const lastIndex = history.length - 1;
  const index = Math.min(selectedIndex ?? lastIndex, lastIndex);
  const contest = history[index];
  const xFor = (point: number) => lastIndex === 0 ? PADDING.left + chartWidth / 2 : PADDING.left + (point / lastIndex) * chartWidth;
  const yFor = (rating: number) => PADDING.top + ((maxRating - rating) / Math.max(1, maxRating - minRating)) * chartHeight;
  const line = history.map((point, pointIndex) => `${xFor(pointIndex)},${yFor(point.rating)}`).join(" ");
  const ticks = Array.from({ length: 5 }, (_, tick) => Math.round(maxRating - ((maxRating - minRating) / 4) * tick));
  const labelIndexes = new Set([0, Math.floor(lastIndex / 2), lastIndex]);
  const duration = Date.parse(history[lastIndex].occurredAt) - Date.parse(history[0].occurredAt);
  const dateFormatter = duration > 180 * 24 * 60 * 60 * 1000 ? longDateFormat : shortDateFormat;
  const change = contest.ratingChange;
  const changeColor = change === null || change === 0 ? "text-sidebar-muted" : change < 0 ? "text-rose-800" : "text-success";

  return (
    <section aria-labelledby={headingId} className="min-w-0">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 id={headingId} className="font-display text-xl font-semibold tracking-[-0.02em]">Rating history</h2>
        <span className="font-mono text-[11px] tabular-nums text-sidebar-muted">{ratingFormat.format(history.length)} rated {history.length === 1 ? "contest" : "contests"}</span>
      </div>
      <div className="rounded-xl border border-card-rule bg-panel px-1 sm:px-2">
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`${platformName} ratings in contest order`} className="block h-auto w-full">
          {ticks.map((value) => {
            const y = yFor(value);
            return (
              <g key={value}>
                <line x1={PADDING.left} x2={WIDTH - PADDING.right} y1={y} y2={y} className="stroke-sidebar-rule" vectorEffect="non-scaling-stroke" />
                <text x={PADDING.left - 8} y={y + 4} textAnchor="end" className="fill-sidebar-muted font-mono text-[13px]">{value}</text>
              </g>
            );
          })}
          {lastIndex > 0 ? (
            <>
              <polygon points={`${PADDING.left},${baseline} ${line} ${WIDTH - PADDING.right},${baseline}`} fill="#e9dfff" />
              <polyline points={line} fill="none" stroke="#6519ed" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            </>
          ) : null}
          <line x1={xFor(index)} x2={xFor(index)} y1={PADDING.top} y2={baseline} stroke="#6519ed" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />
          {history.map((point, pointIndex) => (
            <circle
              key={`${point.contestId}-${point.occurredAt}-${pointIndex}`}
              cx={xFor(pointIndex)}
              cy={yFor(point.rating)}
              r={pointIndex === index ? 5.5 : 3.5}
              fill={pointIndex === index ? "#6519ed" : "#ffffff"}
              stroke="#6519ed"
              strokeWidth="1.5"
              vectorEffect="non-scaling-stroke"
              onPointerEnter={(event) => { if (event.pointerType === "mouse") setSelectedIndex(pointIndex); }}
              onClick={() => setSelectedIndex(pointIndex)}
            >
              <title>{`${point.contestName}, rating ${ratingFormat.format(point.rating)}`}</title>
            </circle>
          ))}
          {[...labelIndexes].map((label) => (
            <text
              key={label}
              x={xFor(label)}
              y={HEIGHT - 9}
              textAnchor={lastIndex === 0 ? "middle" : label === 0 ? "start" : label === lastIndex ? "end" : "middle"}
              className="fill-sidebar-muted font-mono text-[13px]"
            >
              {formatChartDate(history[label].occurredAt, dateFormatter)}
            </text>
          ))}
        </svg>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-sidebar-rule py-3">
        <div className="min-w-0 flex-1 basis-44">
          <time dateTime={contest.occurredAt} className="font-mono text-[11px] text-sidebar-muted">{formatChartDate(contest.occurredAt, contestDateFormat)}</time>
          <p className="text-sm font-semibold [overflow-wrap:anywhere]">{contest.contestName}</p>
          {contest.performance != null ? <p className="mt-1 text-xs text-sidebar-muted">Performance {ratingFormat.format(contest.performance)}</p> : null}
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <p className="font-mono text-sm font-semibold tabular-nums">
            <span className="sr-only">Rating </span>{ratingFormat.format(contest.rating)}
            {change !== null ? <span className={`ml-2 text-xs ${changeColor}`}>{changeFormat.format(change)}</span> : null}
          </p>
          {lastIndex > 0 ? (
            <div className="flex divide-x divide-sidebar-rule rounded-lg border border-card-rule">
              <button type="button" aria-label="Previous rated contest" onClick={() => setSelectedIndex(index - 1)} disabled={index === 0} className="grid size-9 place-items-center hover:enabled:bg-panel">
                <ChevronLeft aria-hidden="true" className="size-4" />
              </button>
              <button type="button" aria-label="Next rated contest" onClick={() => setSelectedIndex(index + 1)} disabled={index === lastIndex} className="grid size-9 place-items-center hover:enabled:bg-panel">
                <ChevronRight aria-hidden="true" className="size-4" />
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
