"use client";

import { useEffect, useState } from "react";
import { hackathonApi } from "../api";
import type { Event, Page, Project } from "../types";
import { getApiErrorMessage } from "@/lib/utils";

type Pickable = Event | Project;
const label = (item: Pickable) => "name" in item ? item.name : item.title;

export function ExistingRecordPicker({ kind, value, selectedItem, onSelect, error }: { kind: "event" | "project"; value: string; selectedItem: Pickable | null; onSelect: (item: Pickable | null) => void; error?: string }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [results, setResults] = useState<Page<Pickable> | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const data = kind === "event" ? await hackathonApi.events(page, query) : await hackathonApi.projects(page, 20, query);
        if (active) { setResults(data); setLoadError(""); }
      } catch (cause) {
        if (active) { setLoadError(getApiErrorMessage(cause, "Could not load records.")); setResults(null); }
      } finally { if (active) setLoading(false); }
    }, 200);
    return () => { active = false; window.clearTimeout(timer); };
  }, [kind, page, query, retry]);

  const options = results?.results ?? [];
  const savedSelection = selectedItem && String(selectedItem.id) === value && !options.some((item) => String(item.id) === value) ? selectedItem : null;
  return <div className="space-y-2">
    <label className="block min-w-0 text-xs font-semibold text-sidebar-muted">Search {kind === "event" ? "hackathons" : "projects"}<input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder={kind === "event" ? "Search by name" : "Search by title"} className="mt-1 min-h-10 w-full min-w-0 rounded-sm border border-sidebar-rule bg-white px-3 py-2 text-sm font-normal text-sidebar-ink" /></label>
    <label className="block min-w-0 text-xs font-semibold text-sidebar-muted">Existing {kind}<select value={value} onChange={(event) => { const item = options.find((candidate) => String(candidate.id) === event.target.value) ?? (savedSelection && String(savedSelection.id) === event.target.value ? savedSelection : null); onSelect(item); }} className="mt-1 min-h-10 w-full min-w-0 rounded-sm border border-sidebar-rule bg-white px-3 py-2 text-sm font-normal text-sidebar-ink"><option value="">Select a {kind}</option>{savedSelection && <option value={savedSelection.id}>{label(savedSelection)} (selected)</option>}{options.map((item) => <option key={item.id} value={item.id}>{label(item)}</option>)}</select></label>
    {selectedItem && value && <p className="text-xs text-[#44582a]">Selected: {label(selectedItem)}</p>}
    {loading && <p role="status" className="text-xs text-sidebar-muted">Loading {kind}s…</p>}
    {!loading && !loadError && results?.count === 0 && <p className="text-xs text-sidebar-muted">No matching {kind}s.</p>}
    {loadError && <p role="alert" className="text-xs text-rose-700">{loadError} <button type="button" onClick={() => setRetry((current) => current + 1)} className="underline">Retry</button></p>}
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs"><button type="button" disabled={!results?.previous || loading} onClick={() => setPage((current) => current - 1)} className="min-h-8 rounded-sm border border-sidebar-rule bg-white px-2.5 hover:enabled:border-sidebar-ink">Previous</button><span>Page {page} · {results?.count ?? 0} results</span><button type="button" disabled={!results?.next || loading} onClick={() => setPage((current) => current + 1)} className="min-h-8 rounded-sm border border-sidebar-rule bg-white px-2.5 hover:enabled:border-sidebar-ink">Next</button></div>
    {error && <p className="text-xs text-rose-600">{error}</p>}
  </div>;
}
