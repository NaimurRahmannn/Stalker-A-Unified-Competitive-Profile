"use client";

import { ArrowRight, ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getDashboardEvents, type DashboardEvent } from "../api";

function formatEventTime(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function EventRow({ event }: { event: DashboardEvent }) {
  return (
    <a
      href={event.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group block border-b border-slate-200 px-5 py-3.5 last:border-b-0 hover:bg-panel hover:text-primary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="min-w-0 text-sm font-semibold leading-5 text-slate-950 group-hover:text-primary">
          {event.title}
        </span>
        <ExternalLink aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-primary" />
      </div>
      <div className="mt-0.5 flex flex-col text-[13px] leading-5 text-slate-500">
        <span className="max-w-full truncate text-slate-700">{event.platform}</span>
        <span className={event.ongoing ? "text-success" : undefined}>
          {event.ongoing ? "Live · Ends " : "Starts "}
          {formatEventTime(event.ongoing ? event.end : event.start)}
        </span>
      </div>
    </a>
  );
}

export function ClistEventsCard() {
  const [events, setEvents] = useState<DashboardEvent[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [requestVersion, setRequestVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void getDashboardEvents().then(
      (response) => {
        if (!cancelled) {
          setEvents(response.events);
          setState("ready");
        }
      },
      () => {
        if (!cancelled) setState("error");
      },
    );
    return () => { cancelled = true; };
  }, [requestVersion]);

  return (
    <section aria-labelledby="sidebar-contests-heading" className="min-w-0">
      <h2 id="sidebar-contests-heading" className="mb-3 font-display text-xl font-semibold tracking-[-0.02em] text-slate-950">Live and upcoming contests</h2>
      <div className="overflow-hidden rounded-xl border border-card-rule bg-white">
      {state === "loading" ? (
        <div aria-label="Loading contests" className="grid gap-2 p-5" role="status">
          {[0, 1, 2].map((index) => (
            <div key={index} className="h-19 animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
      ) : state === "error" ? (
        <div className="px-4 py-6 text-center">
          <p className="text-xs font-medium text-slate-600">Contests are unavailable right now.</p>
          <button
            type="button"
            onClick={() => { setState("loading"); setRequestVersion((value) => value + 1); }}
            className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary-soft"
          >
            Try again
          </button>
        </div>
      ) : events.length === 0 ? (
        <p className="px-4 py-6 text-center text-xs text-slate-600">
          No upcoming contests found.
        </p>
      ) : (
        <div aria-label="Upcoming contests" className="max-h-[26rem] xl:max-h-[35rem] overflow-y-auto">
          {events.slice(0, 30).map((event) => <EventRow key={event.id} event={event} />)}
        </div>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-card-rule bg-panel px-5">
        <Link
          href="/contests"
          className="inline-flex min-h-12 items-center gap-2 rounded-sm text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-primary"
        >
          View all contests
          <ArrowRight aria-hidden="true" className="size-3.5 shrink-0" />
        </Link>
        <span className="text-[13px] text-slate-500">via CLIST</span>
      </div>
      </div>
    </section>
  );
}
