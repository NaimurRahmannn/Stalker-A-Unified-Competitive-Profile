"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { toast } from "sonner";
import { DashboardSidebar } from "@/components/layout/dashboard-sidebar";
import { DashboardMobileNav } from "@/components/layout/dashboard-mobile-nav";
import { useAuth } from "@/hooks/use-auth";
import { getApiErrorMessage } from "@/lib/utils";
import { hackathonApi } from "../api";
import type { Event, EventFilters, Overview, Page, Project, ProjectFilters } from "../types";
import { HackathonEntryForm } from "./hackathon-entry-form";
import { Editor, HackathonDetail } from "./hackathon-detail";
import { DevpostIntegration } from "./devpost-integration";
import { EventDiscoveryFilters, ProjectDiscoveryFilters, initialEventFilters, initialProjectFilters } from "./discovery-filters";
import { ProjectManagementCard } from "./project-management-card";

type PortfolioTab = "events" | "projects" | "devpost";

const portfolioTabs: readonly { id: PortfolioTab; label: string }[] = [
  { id: "events", label: "Events" },
  { id: "projects", label: "Projects" },
  { id: "devpost", label: "Devpost" },
];
const countFormat = new Intl.NumberFormat();
const eventMonth = new Intl.DateTimeFormat(undefined, { month: "short", year: "numeric", timeZone: "UTC" });
const eventDate = new Intl.DateTimeFormat(undefined, { dateStyle: "long", timeZone: "UTC" });
const outlineAction = "inline-flex min-h-9 items-center justify-center gap-2 rounded-sm border border-sidebar-rule px-3 text-xs font-semibold hover:enabled:border-sidebar-ink hover:enabled:bg-[#f5f5ef]";

function PortfolioTabs({ tab, onChange }: { tab: PortfolioTab; onChange: (tab: PortfolioTab) => void }) {
  function moveTab(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    switch (event.key) {
      case "ArrowRight":
        next = (index + 1) % portfolioTabs.length;
        break;
      case "ArrowLeft":
        next = (index - 1 + portfolioTabs.length) % portfolioTabs.length;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = portfolioTabs.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    const { id } = portfolioTabs[next];
    onChange(id);
    document.getElementById(`hackathon-tab-${id}`)?.focus();
  }

  return (
    <div role="tablist" aria-label="Hackathon portfolio" className="flex flex-wrap gap-x-6 border-b border-sidebar-rule sm:gap-x-8">
      {portfolioTabs.map(({ id, label }, index) => (
        <button
          key={id}
          type="button"
          id={`hackathon-tab-${id}`}
          role="tab"
          tabIndex={tab === id ? 0 : -1}
          aria-controls={`hackathon-panel-${id}`}
          aria-selected={tab === id}
          onClick={() => onChange(id)}
          onKeyDown={(event) => moveTab(event, index)}
          className="min-h-11 border-b-2 border-transparent py-2 text-sm font-medium text-sidebar-muted hover:border-sidebar-rule hover:text-sidebar-ink focus-visible:outline-offset-1 aria-selected:border-sidebar-ink aria-selected:font-semibold aria-selected:text-sidebar-ink sm:min-h-12"
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function PortfolioSummary({ overview }: { overview: Overview }) {
  const metrics = [
    ["Hackathons attended", overview.hackathons_attended],
    ["Projects submitted", overview.projects_submitted],
    ["Achievements recorded", overview.achievements_recorded],
    ["Placements recorded", overview.placements_recorded],
  ] as const;

  return (
    <dl aria-label="Hackathon portfolio totals" className="mb-5 grid grid-cols-2 gap-px border border-sidebar-rule bg-sidebar-rule sm:mb-7 sm:grid-cols-4">
      {metrics.map(([label, value]) => (
        <div key={label} className="flex min-w-0 flex-col-reverse justify-end gap-2 bg-[#f5f5ef] px-3 py-4 sm:px-5 sm:py-5">
          <dt className="text-xs font-medium leading-snug text-sidebar-muted sm:text-sm">{label}</dt>
          <dd className="font-mono text-xl font-semibold leading-none tracking-tight tabular-nums sm:text-2xl lg:text-3xl">{countFormat.format(value)}</dd>
        </div>
      ))}
    </dl>
  );
}

function PortfolioPagination({ page, data, busy, label, onPrevious, onNext }: {
  page: number;
  data: Page<unknown> | null;
  busy: boolean;
  label: string;
  onPrevious: () => void;
  onNext: () => void;
}) {
  if (!data?.previous && !data?.next) return null;
  return (
    <nav aria-label={`${label} pages`} className="mt-4 flex flex-wrap items-center justify-between gap-2">
      <button type="button" disabled={!data.previous || busy} onClick={onPrevious} className={outlineAction}>
        <ChevronLeft aria-hidden="true" className="size-3.5" />Previous
      </button>
      <span className="font-mono text-[11px] text-sidebar-muted">Page {page}</span>
      <button type="button" disabled={!data.next || busy} onClick={onNext} className={outlineAction}>
        Next<ChevronRight aria-hidden="true" className="size-3.5" />
      </button>
    </nav>
  );
}

function EventRecord({ event, expanded, onToggle, children }: {
  event: Event;
  expanded: boolean;
  onToggle: () => void;
  children?: ReactNode;
}) {
  const date = event.start_date ? new Date(`${event.start_date}T00:00:00Z`) : null;
  const start = date && Number.isFinite(date.getTime()) ? date : null;
  const status = event.participation?.status;
  const details = [event.organizer, event.format === "unknown" ? "" : event.format.replaceAll("_", " "), event.source === "devpost" ? "Devpost import" : "Manual"].filter(Boolean);

  return (
    <li className="min-w-0">
      <div className={`grid grid-cols-[4.1rem_minmax(0,1fr)] gap-x-3 py-3.5 sm:grid-cols-[5.25rem_minmax(0,1fr)_auto] sm:items-center sm:gap-x-5 sm:py-4 ${expanded ? "bg-[#f9f9f6]" : ""}`}>
        <div className="border-r border-sidebar-rule pr-2 pl-2.5 sm:px-3">
          {start ? (
            <time dateTime={event.start_date ?? undefined} title={eventDate.format(start)} className="block font-mono text-sidebar-muted">
              <span className="block text-xl font-semibold leading-none text-sidebar-ink sm:text-2xl">{String(start.getUTCDate()).padStart(2, "0")}</span>
              <span className="mt-1 block text-[10px] leading-4">{eventMonth.format(start)}</span>
            </time>
          ) : <span className="block py-1 font-mono text-[10px] leading-4 text-sidebar-muted">Date not set</span>}
        </div>
        <div className="min-w-0 pr-2.5 sm:pr-0">
          <h3 className="text-sm font-semibold leading-snug [overflow-wrap:anywhere] sm:text-base">{event.name}</h3>
          <p className="mt-1 text-xs leading-5 text-sidebar-muted [overflow-wrap:anywhere]">{details.join(" · ")}</p>
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-sidebar-muted">
            <span className={`font-semibold capitalize ${status === "submitted" ? "text-[#44582a]" : "text-sidebar-ink"}`}>{status || "No participation"}</span>
            <span>{event.submissions.length} submission{event.submissions.length === 1 ? "" : "s"}</span>
            <span>{event.achievements.length} achievement{event.achievements.length === 1 ? "" : "s"}</span>
          </div>
        </div>
        <div className="col-start-2 mt-2 justify-self-start sm:col-start-3 sm:mt-0 sm:mr-3 sm:justify-self-end">
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={expanded}
            aria-controls={expanded ? `hackathon-detail-${event.id}` : undefined}
            className="inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold hover:underline hover:underline-offset-4"
          >
            {expanded ? "Hide details" : "View & manage"}
            <ChevronDown aria-hidden="true" className={`size-3.5 shrink-0 ${expanded ? "rotate-180" : ""}`} />
          </button>
        </div>
      </div>
      {expanded ? <div id={`hackathon-detail-${event.id}`} className="min-w-0 bg-[#f9f9f6] px-2.5 pt-1 pb-3 sm:px-3">{children}</div> : null}
    </li>
  );
}

export function HackathonPageContent() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const [overview, setOverview] = useState<Overview | null>(null);
  const [events, setEvents] = useState<Page<Event> | null>(null);
  const [projects, setProjects] = useState<Page<Project> | null>(null);
  const [eventPage, setEventPage] = useState(1);
  const [projectPage, setProjectPage] = useState(1);
  const [eventFilters, setEventFilters] = useState<EventFilters>(initialEventFilters);
  const [projectFilters, setProjectFilters] = useState<ProjectFilters>(initialProjectFilters);
  const [tab, setTab] = useState<PortfolioTab>("events");
  const [devpostOpened, setDevpostOpened] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [editingProject, setEditingProject] = useState<number | null>(null);
  const [deletingProject, setDeletingProject] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState("");
  const addButton = useRef<HTMLButtonElement>(null);
  const addForm = useRef<HTMLDivElement>(null);
  const focusAddForm = useRef(false);
  const requestSerial = useRef(0);
  const invalidateRequests = useCallback(() => { requestSerial.current += 1; }, []);

  const refresh = useCallback(async () => {
    const serial = ++requestSerial.current;
    setFetching(true);
    try {
      const [summary, eventData, projectData] = await Promise.all([
        hackathonApi.overview(), hackathonApi.events(eventPage, "", eventFilters),
        hackathonApi.projects(projectPage, 20, "", projectFilters),
      ]);
      if (serial === requestSerial.current) {
        setOverview(summary); setEvents(eventData); setProjects(projectData); setError("");
      }
    } catch (cause) {
      if (serial === requestSerial.current) setError(getApiErrorMessage(cause, "Could not load hackathons."));
    } finally {
      if (serial === requestSerial.current) { setFetching(false); setLoading(false); }
    }
  }, [eventPage, eventFilters, projectPage, projectFilters]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { router.replace("/login"); return; }
    const timer = window.setTimeout(() => void refresh(), 0);
    return () => { window.clearTimeout(timer); invalidateRequests(); };
  }, [authLoading, user, router, refresh, invalidateRequests]);

  useEffect(() => {
    if (!adding || tab !== "events" || !focusAddForm.current || !addForm.current) return;
    addForm.current.focus();
    focusAddForm.current = false;
  }, [adding, tab]);

  const changeEventFilters = (next: EventFilters) => { setEventFilters(next); setEventPage(1); setSelected(null); };
  const changeProjectFilters = (next: ProjectFilters) => { setProjectFilters(next); setProjectPage(1); };

  function selectTab(next: PortfolioTab) {
    if (next === "devpost") setDevpostOpened(true);
    setTab(next);
  }

  function openAddForm() {
    if (adding && tab === "events") {
      addForm.current?.focus();
      return;
    }
    focusAddForm.current = true;
    setAdding(true);
    setTab("events");
  }

  function closeAddForm() {
    setAdding(false);
    addButton.current?.focus();
  }

  async function entrySaved() {
    setAdding(false);
    setSelected(null);
    if (eventPage === 1) await refresh();
    else setEventPage(1);
    toast.success("Hackathon saved");
  }

  const deleteProject = async (id: number) => {
    if (deletingProject || !window.confirm("Delete this project? All of its hackathon submissions will also be deleted.")) return;
    setDeletingProject(id);
    try { await hackathonApi.remove("projects", id); toast.success("Project deleted"); await refresh(); }
    catch (cause) { toast.error(getApiErrorMessage(cause, "Could not delete project.")); }
    finally { setDeletingProject(null); }
  };

  const pending = authLoading || !user || loading;

  return (
    <main className="min-h-screen bg-sidebar-surface text-sidebar-ink">
      <div className="mx-auto grid min-h-screen w-full grid-cols-1 overflow-x-clip lg:grid-cols-[256px_minmax(0,1fr)]">
        <aside className="hidden bg-sidebar-surface lg:sticky lg:top-0 lg:block lg:h-dvh lg:self-start lg:overflow-y-auto lg:overscroll-y-contain lg:[scrollbar-width:thin] lg:border-r lg:border-sidebar-rule">
          <DashboardSidebar activeItem="hackathon" />
        </aside>
        <div className="min-w-0">
          <DashboardMobileNav activeItem="hackathon" />
          <div className="mx-auto max-w-[76rem] px-4 pt-7 pb-10 sm:px-7 sm:pt-9 lg:px-9 lg:pt-12 xl:px-12">
            <header className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b-2 border-sidebar-ink pb-4 sm:mb-7 sm:pb-5">
              <h1 className="text-[2rem] font-semibold leading-none tracking-[-0.045em] sm:text-[2.75rem] lg:text-5xl">Hackathons</h1>
              <button
                ref={addButton}
                type="button"
                onClick={openAddForm}
                disabled={pending}
                className="inline-flex min-h-10 items-center gap-2 rounded-sm bg-sidebar-ink px-3 text-xs font-semibold text-white hover:enabled:bg-[#3c4234] sm:text-sm"
              >
                <Plus aria-hidden="true" className="size-4" />
                Add Hackathon
              </button>
            </header>
            {pending ? (
              <p role="status" className="border-y border-sidebar-rule bg-[#f5f5ef] px-4 py-6 text-sm text-sidebar-muted">Loading hackathons…</p>
            ) : (
              <>
                {error ? (
                  <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 border-l-2 border-rose-800 bg-rose-50/60 px-3 py-2.5 text-sm text-rose-900 sm:px-4">
                    <p>{error}{overview ? " Showing the last loaded portfolio." : ""}</p>
                    <button type="button" onClick={() => void refresh()} disabled={fetching} className={outlineAction + " bg-white"}>Retry</button>
                  </div>
                ) : null}
                {overview ? <PortfolioSummary overview={overview} /> : null}
                <PortfolioTabs tab={tab} onChange={selectTab} />

                <section id="hackathon-panel-events" role="tabpanel" aria-labelledby="hackathon-tab-events" hidden={tab !== "events"} tabIndex={0} className="mt-5 min-w-0">
                  {adding ? (
                    <div ref={addForm} tabIndex={-1} className="mb-6">
                      <HackathonEntryForm onCancel={closeAddForm} onSaved={entrySaved} />
                    </div>
                  ) : null}
                  <h2 className="text-lg font-semibold tracking-tight">Your hackathons</h2>
                  <EventDiscoveryFilters filters={eventFilters} onChange={changeEventFilters} onReset={() => changeEventFilters(initialEventFilters)} />
                  {events ? (
                    <>
                      <p role="status" className="my-3 font-mono text-[11px] text-sidebar-muted">
                        {fetching ? "Updating results…" : `${countFormat.format(events.count)} matching hackathon${events.count === 1 ? "" : "s"}`}
                      </p>
                      {events.results.length ? (
                        <ul role="list" className="divide-y divide-sidebar-rule border-y border-sidebar-rule">
                          {events.results.map((event) => (
                            <EventRecord key={event.id} event={event} expanded={selected === event.id} onToggle={() => setSelected((current) => current === event.id ? null : event.id)}>
                              {selected === event.id ? (
                                <HackathonDetail event={event} projects={projects?.results ?? []} refresh={refresh} onDeleted={() => setSelected(null)} />
                              ) : null}
                            </EventRecord>
                          ))}
                        </ul>
                      ) : (
                        <p className="border-y border-sidebar-rule bg-[#f5f5ef] px-4 py-5 text-sm text-sidebar-muted">No hackathons match these filters.</p>
                      )}
                    </>
                  ) : null}
                  <PortfolioPagination page={eventPage} data={events} busy={fetching} label="Hackathon"
                    onPrevious={() => { setSelected(null); setEventPage((page) => page - 1); }}
                    onNext={() => { setSelected(null); setEventPage((page) => page + 1); }}
                  />
                </section>

                <section id="hackathon-panel-projects" role="tabpanel" aria-labelledby="hackathon-tab-projects" hidden={tab !== "projects"} tabIndex={0} className="mt-5 min-w-0">
                  <h2 className="text-lg font-semibold tracking-tight">Your projects</h2>
                  <p className="mt-1 max-w-prose text-xs leading-5 text-sidebar-muted">Published projects appear on your public profile. Hackathon participation has its own visibility setting.</p>
                  <ProjectDiscoveryFilters filters={projectFilters} onChange={changeProjectFilters} onReset={() => changeProjectFilters(initialProjectFilters)} />
                  {projects ? (
                    <>
                      <p role="status" className="my-3 font-mono text-[11px] text-sidebar-muted">
                        {fetching ? "Updating results…" : `${countFormat.format(projects.count)} matching project${projects.count === 1 ? "" : "s"}`}
                      </p>
                      {projects.results.length ? (
                        <div className="divide-y divide-sidebar-rule border-y border-sidebar-rule">
                          {projects.results.map((project) => (
                            <ProjectManagementCard key={project.id} project={project} onSaved={refresh} onEdit={() => setEditingProject(project.id)} onDelete={() => void deleteProject(project.id)} deleting={deletingProject === project.id}>
                              {editingProject === project.id ? (
                                <Editor resource="projects" record={project as unknown as Record<string, unknown>} onCancel={() => setEditingProject(null)} onSaved={async () => { setEditingProject(null); await refresh(); }} />
                              ) : null}
                            </ProjectManagementCard>
                          ))}
                        </div>
                      ) : (
                        <p className="border-y border-sidebar-rule bg-[#f5f5ef] px-4 py-5 text-sm text-sidebar-muted">No projects match these filters.</p>
                      )}
                    </>
                  ) : null}
                  <PortfolioPagination
                    page={projectPage} data={projects} busy={fetching} label="Project"
                    onPrevious={() => setProjectPage((page) => page - 1)} onNext={() => setProjectPage((page) => page + 1)}
                  />
                </section>

                <section id="hackathon-panel-devpost" role="tabpanel" aria-labelledby="hackathon-tab-devpost" hidden={tab !== "devpost"} tabIndex={0} className="mt-5 min-w-0">
                  {devpostOpened ? <DevpostIntegration onImported={refresh} /> : null}
                </section>
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
