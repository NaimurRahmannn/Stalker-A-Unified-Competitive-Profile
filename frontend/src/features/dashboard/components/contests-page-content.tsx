"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUpRight, Search } from "lucide-react";
import { DashboardMobileNav } from "@/components/layout/dashboard-mobile-nav";
import { useAuth } from "@/hooks/use-auth";
import { getDashboardEvents, type DashboardEvent } from "../api";
import { getContestCategory, type ContestCategory } from "../contest-categories";

type ContestFilter = "all" | "live" | "upcoming";
type CategoryFilter = "all" | ContestCategory;
type CategorizedEvent = DashboardEvent & { category: ContestCategory };

const categoryFilters = ["all", "hackathon", "ctf", "datathon", "competitive-programming", "other"] as const;
const categoryLabels: Record<CategoryFilter, string> = {
  all: "All categories",
  hackathon: "Hackathon",
  ctf: "CTF",
  datathon: "Datathon",
  "competitive-programming": "Competitive Programming",
  other: "Other",
};
const eventGroupClass = "grid border-t border-sidebar-rule sm:grid-cols-[7.5rem_minmax(0,1fr)] xl:grid-cols-[8.5rem_minmax(0,1fr)]";
const eventListClass = "min-w-0 divide-y divide-sidebar-rule/60 sm:border-l sm:border-sidebar-rule";
const clockFormat = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const dateClockFormat = new Intl.DateTimeFormat(undefined, {
  month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});
const weekdayFormat = new Intl.DateTimeFormat(undefined, { weekday: "short" });
const monthFormat = new Intl.DateTimeFormat(undefined, { month: "short" });
const todayFormat = new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });

function eventPhase(event: DashboardEvent, now: number): "live" | "upcoming" | "ended" {
  if (Date.parse(event.end) <= now) return "ended";
  return Date.parse(event.start) <= now ? "live" : "upcoming";
}

function localDateKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function formatMinutes(minutes: number) {
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const remainingMinutes = minutes % 60;
  if (days) return hours ? `${days}d ${hours}h` : `${days}d`;
  if (hours) return remainingMinutes ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
  return `${remainingMinutes}m`;
}

function AgendaEvent({ event, now, live }: { event: CategorizedEvent; now: number; live: boolean }) {
  const start = Date.parse(event.start);
  const end = Date.parse(event.end);
  const timestamp = live ? end : start;
  const date = new Date(timestamp);
  const clock = live && localDateKey(date) !== localDateKey(new Date(now)) ? dateClockFormat : clockFormat;
  const duration = formatMinutes(Math.max(1, Math.round((end - start) / 60_000)));
  const remaining = formatMinutes(Math.max(1, Math.ceil((timestamp - now) / 60_000)));

  return (
    <li>
      <article className="grid min-w-0 gap-2 px-3 py-3.5 hover:bg-[#f9f9f6] sm:grid-cols-[minmax(0,1fr)_9rem] sm:items-center sm:gap-5 sm:px-5 sm:py-4">
        <div className="min-w-0">
          <h4 className="text-sm font-semibold leading-snug sm:text-base">
            <a
              href={event.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex max-w-full items-start gap-1.5 [overflow-wrap:anywhere] hover:underline hover:decoration-sidebar-muted hover:underline-offset-3"
            >
              <span>{event.title}</span>
              <ArrowUpRight aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-sidebar-muted" />
            </a>
          </h4>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 text-xs leading-5 text-sidebar-muted">
            <span className="[overflow-wrap:anywhere]">{event.platform}</span>
            <span className="border-l border-sidebar-rule pl-2.5">{categoryLabels[event.category]}</span>
            <span className="border-l border-sidebar-rule pl-2.5 tabular-nums"><span className="sr-only">Duration </span>{duration}</span>
          </div>
        </div>
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 font-mono leading-5 tabular-nums sm:flex-col sm:items-end sm:text-right">
          <span className={`text-xs font-semibold ${live ? "text-[#3f5321]" : "text-sidebar-ink"}`}>
            {live ? "Ends " : <span className="sr-only">Starts </span>}
            <time dateTime={live ? event.end : event.start}>{clock.format(date)}</time>
          </span>
          <span className="text-[11px] text-sidebar-muted">{live ? `${remaining} left` : `In ${remaining}`}</span>
        </div>
      </article>
    </li>
  );
}

function ContestAgenda({ events, now }: { events: CategorizedEvent[]; now: number }) {
  const today = new Date(now);
  const tomorrow = new Date(now);
  tomorrow.setDate(today.getDate() + 1);
  const todayKey = localDateKey(today);
  const tomorrowKey = localDateKey(tomorrow);
  const live: CategorizedEvent[] = [];
  const upcoming: CategorizedEvent[] = [];

  for (const event of events) {
    (eventPhase(event, now) === "live" ? live : upcoming).push(event);
  }
  live.sort((a, b) => Date.parse(a.end) - Date.parse(b.end) || a.id - b.id);
  upcoming.sort((a, b) => Date.parse(a.start) - Date.parse(b.start) || a.id - b.id);

  const days = new Map<string, { date: Date; events: CategorizedEvent[] }>();
  for (const event of upcoming) {
    const date = new Date(event.start);
    const key = localDateKey(date);
    const group = days.get(key);
    if (group) group.events.push(event);
    else days.set(key, { date, events: [event] });
  }

  return (
    <section aria-labelledby="contest-agenda-heading" className="border-b border-sidebar-rule">
      <h2 id="contest-agenda-heading" className="sr-only">Contest schedule</h2>
      {live.length ? (
        <section aria-labelledby="live-contests-heading" className={eventGroupClass}>
          <div className="bg-[#edf1df] px-3 py-2.5 sm:py-4">
            <h3 id="live-contests-heading" className="flex items-center gap-2 text-sm font-semibold text-[#364821]">
              <span aria-hidden="true" className="size-2 shrink-0 bg-[#668334]" />
              Live now
            </h3>
          </div>
          <ul className={eventListClass}>
            {live.map((event) => <AgendaEvent key={event.id} event={event} now={now} live />)}
          </ul>
        </section>
      ) : null}
      {[...days].map(([key, { date, events: dayEvents }]) => {
        const label = key === todayKey ? "Today" : key === tomorrowKey ? "Tomorrow" : weekdayFormat.format(date);
        const dateLabel = monthFormat.format(date);
        return (
          <section key={key} aria-labelledby={`contests-${key}`} className={eventGroupClass}>
            <h3 id={`contests-${key}`} className="bg-[#f5f5ef] px-3 py-2.5 sm:py-4">
              <time dateTime={key} className="flex items-center gap-2.5 sm:items-start sm:gap-2">
                <span className="font-mono text-xl font-semibold leading-none tracking-tight tabular-nums sm:text-2xl">{date.getDate()}</span>
                <span className="flex items-baseline gap-1.5 leading-4 sm:flex-col sm:gap-0">
                  <span className="text-xs font-semibold">{label}</span>
                  <span className="text-[11px] font-normal text-sidebar-muted">
                    {dateLabel}{date.getFullYear() !== today.getFullYear() ? ` ${date.getFullYear()}` : ""}
                  </span>
                </span>
              </time>
            </h3>
            <ul className={eventListClass}>
              {dayEvents.map((event) => <AgendaEvent key={event.id} event={event} now={now} live={false} />)}
            </ul>
          </section>
        );
      })}
    </section>
  );
}

export function ContestsPageContent() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const [events, setEvents] = useState<DashboardEvent[]>([]);
  const [nextPage, setNextPage] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(false);
  const [retryVersion, setRetryVersion] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [query, setQuery] = useState("");
  const [platform, setPlatform] = useState("");
  const [filter, setFilter] = useState<ContestFilter>("all");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const requestVersion = useRef(0);
  const loadInFlight = useRef(false);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    const version = ++requestVersion.current;
    void getDashboardEvents(1).then(
      (response) => {
        if (version !== requestVersion.current) return;
        setEvents(response.events);
        setNextPage(response.next_page);
        setError(false);
        setLoading(false);
      },
      () => {
        if (version !== requestVersion.current) return;
        setError(true);
        setLoading(false);
      },
    );
    return () => { requestVersion.current += 1; };
  }, [authLoading, user, router, retryVersion]);

  async function loadMore() {
    if (nextPage === null || loadInFlight.current) return;
    loadInFlight.current = true;
    setLoadingMore(true);
    setLoadMoreError(false);
    const version = requestVersion.current;
    try {
      const response = await getDashboardEvents(nextPage);
      if (version !== requestVersion.current) return;
      setEvents((current) => {
        const seen = new Set(current.map((event) => event.id));
        return [...current, ...response.events.filter((event) => !seen.has(event.id))];
      });
      setNextPage(response.next_page);
    } catch {
      if (version === requestVersion.current) setLoadMoreError(true);
    } finally {
      loadInFlight.current = false;
      if (version === requestVersion.current) setLoadingMore(false);
    }
  }

  const categorizedEvents = useMemo(
    () => events.map((event) => ({ ...event, category: getContestCategory(event) })),
    [events],
  );
  const activeEvents = categorizedEvents.filter((event) => eventPhase(event, now) !== "ended");
  const categoryEvents = category === "all" ? activeEvents : activeEvents.filter((event) => event.category === category);
  const platforms = [...new Set(categoryEvents.map((event) => event.platform))].sort((a, b) => a.localeCompare(b));
  const search = query.trim().toLocaleLowerCase();
  const visibleEvents = categoryEvents.filter((event) =>
    (filter === "all" || eventPhase(event, now) === filter)
    && (!platform || event.platform === platform)
    && (!search || `${event.title} ${event.platform}`.toLocaleLowerCase().includes(search)),
  );
  const hasFilters = Boolean(query || platform || filter !== "all" || category !== "all");

  function selectCategory(value: CategoryFilter) {
    setCategory(value);
    const includesPlatform = activeEvents.some((event) =>
      event.platform === platform && (value === "all" || event.category === value),
    );
    if (platform && !includesPlatform) {
      setPlatform("");
    }
  }

  function clearFilters() {
    setCategory("all");
    setFilter("all");
    setPlatform("");
    setQuery("");
  }

  const isPending = authLoading || !user || loading;
  const isReady = !isPending && !error;

  return (
    <div className="min-w-0 bg-sidebar-surface text-sidebar-ink">
      <DashboardMobileNav activeItem="contests" />
      <div className="mx-auto max-w-[76rem] px-4 pt-7 pb-10 sm:px-7 sm:pt-9 lg:px-9 lg:pt-12 xl:px-12">
        <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b-2 border-sidebar-ink pb-4 sm:pb-5">
          <h1 className="text-[2rem] font-semibold leading-none tracking-[-0.045em] sm:text-[2.75rem] lg:text-5xl">Contest calendar</h1>
          {isReady ? (
            <div className="flex flex-wrap gap-x-2 font-mono text-[11px] leading-5 text-sidebar-muted sm:flex-col sm:items-end sm:text-xs">
              <time dateTime={localDateKey(new Date(now))} className="font-semibold text-sidebar-ink">{todayFormat.format(now)}</time>
              <span>Local time · {clockFormat.resolvedOptions().timeZone}</span>
            </div>
          ) : null}
        </header>

        {isReady && events.length > 0 ? (
          <>
            <div role="group" aria-label="Contest category" className="flex flex-wrap gap-x-4 border-b border-sidebar-rule sm:gap-x-6">
              {categoryFilters.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={category === value}
                  onClick={() => selectCategory(value)}
                  className="min-h-10 border-b-2 border-transparent py-2.5 text-left text-xs font-medium text-sidebar-muted hover:border-sidebar-rule hover:text-sidebar-ink focus-visible:outline-offset-1 aria-pressed:border-sidebar-ink aria-pressed:font-semibold aria-pressed:text-sidebar-ink sm:min-h-12 sm:text-sm"
                >
                  {categoryLabels[value]}
                </button>
              ))}
            </div>
            <div className="grid gap-2 pt-3 min-[380px]:grid-cols-2 sm:grid-cols-[minmax(0,1fr)_minmax(8rem,11rem)_auto] sm:items-center sm:gap-3 sm:pt-4">
              <label className="relative block min-w-0 min-[380px]:col-span-2 sm:col-span-1">
                <span className="sr-only">Search loaded contests</span>
                <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-sidebar-muted" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search contests"
                  className="h-10 w-full rounded-sm border border-sidebar-rule bg-white px-3 pl-9 text-sm placeholder:text-sidebar-muted"
                />
              </label>
              <label className="block min-w-0">
                <span className="sr-only">Filter loaded contests by platform</span>
                <select
                  value={platform}
                  onChange={(event) => setPlatform(event.target.value)}
                  className="h-10 w-full truncate rounded-sm border border-sidebar-rule bg-white px-2.5 text-xs sm:text-sm"
                >
                  <option value="">All platforms</option>
                  {platforms.map((name) => <option key={name} value={name}>{name}</option>)}
                </select>
              </label>
              <div role="group" aria-label="Contest status" className="flex min-w-0 divide-x divide-sidebar-rule rounded-sm border border-sidebar-rule">
                {(["all", "live", "upcoming"] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={filter === value}
                    onClick={() => setFilter(value)}
                    className="min-h-[2.375rem] flex-1 px-1.5 text-xs font-medium capitalize text-sidebar-muted hover:bg-[#f5f5ef] hover:text-sidebar-ink aria-pressed:bg-[#edf1df] aria-pressed:font-semibold aria-pressed:text-sidebar-ink sm:flex-none sm:px-3"
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-3 py-1.5 text-xs text-sidebar-muted">
              <p aria-live="polite" className="font-mono text-[11px] tabular-nums">{visibleEvents.length} of {activeEvents.length} loaded contests</p>
              {hasFilters && visibleEvents.length > 0 ? (
                <button type="button" onClick={clearFilters} className="min-h-7 font-semibold text-sidebar-ink underline decoration-sidebar-rule underline-offset-3">Clear filters</button>
              ) : null}
            </div>
          </>
        ) : null}

        {isPending ? (
          <div aria-label="Loading contests" role="status" className="mt-4 border-b border-sidebar-rule">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className={eventGroupClass}>
                <span className="h-9 bg-[#f5f5ef] sm:h-full" />
                <div className="px-3 py-4 sm:border-l sm:border-sidebar-rule sm:px-5">
                  <div className="h-4 w-3/5 animate-pulse bg-[#eeeee7]" />
                  <div className="mt-2 h-3 w-1/3 animate-pulse bg-[#f5f5ef]" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div role="alert" className="border-b border-sidebar-rule bg-[#f5f5ef] px-4 py-8">
            <p className="text-sm font-semibold">Contests are unavailable right now.</p>
            <button
              type="button"
              onClick={() => { setLoading(true); setRetryVersion((version) => version + 1); }}
              className="mt-3 min-h-10 rounded-sm border border-sidebar-rule bg-white px-3 text-sm font-semibold hover:border-sidebar-ink"
            >
              Try again
            </button>
          </div>
        ) : visibleEvents.length === 0 ? (
          <div className="border-y border-sidebar-rule bg-[#f5f5ef] px-4 py-8 text-sm">
            <p>{hasFilters ? "No loaded contests match your filters." : "No live or upcoming contests are available right now."}</p>
            {hasFilters ? (
              <button type="button" onClick={clearFilters} className="mt-2 min-h-9 font-semibold underline decoration-sidebar-muted underline-offset-3">Clear filters</button>
            ) : null}
          </div>
        ) : (
          <ContestAgenda events={visibleEvents} now={now} />
        )}

        {isReady ? (
          <footer className="flex flex-wrap items-center justify-between gap-3 pt-4">
            {loadMoreError ? <p role="alert" className="w-full text-sm text-rose-800">Could not load more contests. Try again.</p> : null}
            {nextPage !== null ? (
              <button
                type="button"
                onClick={() => void loadMore()}
                disabled={loadingMore}
                className="inline-flex min-h-10 items-center gap-2 rounded-sm border border-sidebar-rule bg-white px-3 text-xs font-semibold hover:border-sidebar-ink sm:text-sm"
              >
                {loadingMore ? "Loading contests..." : "Load more contests"}
                {!loadingMore ? <ArrowDown aria-hidden="true" className="size-3.5" /> : null}
              </button>
            ) : null}
            <span className="ml-auto font-mono text-[11px] text-sidebar-muted">Events from CLIST</span>
          </footer>
        ) : null}
      </div>
    </div>
  );
}
