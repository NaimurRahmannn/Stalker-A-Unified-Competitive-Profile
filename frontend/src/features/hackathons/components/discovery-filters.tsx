"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown, Search } from "lucide-react";
import type { EventFilters, ProjectFilters } from "../types";

export const initialProjectFilters: ProjectFilters = { search: "", source: "", visibility: "", technology: "", ordering: "newest" };
export const initialEventFilters: EventFilters = { name: "", status: "", year: "", event_format: "", source: "", ordering: "newest" };

const inputClass = "h-10 w-full min-w-0 rounded-sm border border-sidebar-rule bg-white px-2.5 text-sm font-normal text-sidebar-ink placeholder:text-sidebar-muted/80";
const labelClass = "flex min-w-0 flex-col gap-1 text-xs font-medium text-sidebar-muted";

function SelectField({ label, value, options, onChange }: { label: string; value: string; options: Array<[string, string]>; onChange: (value: string) => void }) {
  return (
    <label className={labelClass}>
      {label}
      <select aria-label={label} className={inputClass} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
      </select>
    </label>
  );
}

function SearchField({ label, placeholder, value, onChange }: { label: string; placeholder: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className={`${labelClass} col-span-full sm:col-span-1`}>
      {label}
      <span className="relative block min-w-0">
        <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
        <input className={`${inputClass} pl-9`} value={value} onChange={(event) => onChange(event.target.value)} maxLength={100} placeholder={placeholder} />
      </span>
    </label>
  );
}

function FilterToolbar({ label, search, sort, active, resetLabel, onReset, children }: {
  label: string;
  search: ReactNode;
  sort: ReactNode;
  active: number;
  resetLabel: string;
  onReset: () => void;
  children: ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();

  return (
    <div role="group" aria-label={label} className="mt-3 min-w-0">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(8rem,13rem)_auto] sm:gap-3">
        {search}
        {sort}
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={id}
          onClick={() => setExpanded((value) => !value)}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-sm border border-sidebar-rule px-2.5 text-xs font-semibold hover:border-sidebar-ink hover:bg-[#f5f5ef] sm:gap-2 sm:px-3"
        >
          More filters
          {active > 0 ? <span className="font-mono text-[11px] tabular-nums text-sidebar-muted">({active})</span> : null}
          <ChevronDown aria-hidden="true" className={`size-3.5 shrink-0 ${expanded ? "rotate-180" : ""}`} />
        </button>
      </div>
      <div id={id} hidden={!expanded} className="mt-3 grid grid-cols-2 items-end gap-3 border-y border-sidebar-rule bg-[#f5f5ef] p-3 lg:grid-cols-5">
        {children}
        <button type="button" onClick={onReset} className="min-h-10 justify-self-start rounded-sm border border-sidebar-rule bg-white px-2.5 py-1.5 text-left text-xs font-semibold hover:border-sidebar-ink">
          {resetLabel}
        </button>
      </div>
    </div>
  );
}

export function ProjectDiscoveryFilters({ filters, onChange, onReset }: {
  filters: ProjectFilters; onChange: (value: ProjectFilters) => void; onReset: () => void;
}) {
  const change = (key: keyof ProjectFilters, value: string) => onChange({ ...filters, [key]: value });

  return (
    <FilterToolbar
      label="Project filters"
      search={<SearchField label="Search projects" value={filters.search} onChange={(value) => change("search", value)} placeholder="Title or description" />}
      sort={<SelectField label="Sort projects" value={filters.ordering} options={[
        ["newest", "Newest created"], ["oldest", "Oldest created"], ["recently_updated", "Recently updated"], ["title_asc", "Title A–Z"], ["title_desc", "Title Z–A"],
      ]} onChange={(value) => change("ordering", value)} />}
      active={[filters.source, filters.visibility, filters.technology].filter(Boolean).length}
      resetLabel="Reset project filters"
      onReset={onReset}
    >
      <SelectField label="Project source" value={filters.source} options={[["", "All sources"], ["manual", "Manual"], ["devpost", "Devpost"]]} onChange={(value) => change("source", value)} />
      <SelectField label="Project visibility" value={filters.visibility} options={[["", "All visibility"], ["public", "Published"], ["private", "Private"]]} onChange={(value) => change("visibility", value)} />
      <label className={labelClass}>
        Technology
        <input className={inputClass} value={filters.technology} onChange={(event) => change("technology", event.target.value)} maxLength={100} placeholder="Exact technology name" />
      </label>
    </FilterToolbar>
  );
}

export function EventDiscoveryFilters({ filters, onChange, onReset }: {
  filters: EventFilters; onChange: (value: EventFilters) => void; onReset: () => void;
}) {
  const change = (key: keyof EventFilters, value: string) => onChange({ ...filters, [key]: value });

  return (
    <FilterToolbar
      label="Hackathon filters"
      search={<SearchField label="Search hackathons" value={filters.name} onChange={(value) => change("name", value)} placeholder="Event name" />}
      sort={<SelectField label="Sort hackathons" value={filters.ordering} options={[
        ["newest", "Newest recorded"], ["oldest", "Oldest recorded"], ["date_newest", "Event date newest"], ["date_oldest", "Event date oldest"], ["name_asc", "Name A–Z"],
      ]} onChange={(value) => change("ordering", value)} />}
      active={[filters.status, filters.year, filters.event_format, filters.source].filter(Boolean).length}
      resetLabel="Reset hackathon filters"
      onReset={onReset}
    >
      <SelectField label="Participation status" value={filters.status} options={[
        ["", "All statuses"], ["registered", "Registered"], ["attended", "Attended"], ["submitted", "Submitted"],
      ]} onChange={(value) => change("status", value)} />
      <label className={labelClass}>
        Event year
        <input className={inputClass} type="number" min="1" max="9999" value={filters.year} onChange={(event) => change("year", event.target.value)} placeholder="Any year" />
      </label>
      <SelectField label="Event format" value={filters.event_format} options={[
        ["", "All formats"], ["online", "Online"], ["in_person", "In person"], ["hybrid", "Hybrid"], ["unknown", "Unknown"],
      ]} onChange={(value) => change("event_format", value)} />
      <SelectField label="Event source" value={filters.source} options={[["", "All sources"], ["manual", "Manual"], ["devpost", "Devpost"]]} onChange={(value) => change("source", value)} />
    </FilterToolbar>
  );
}
