"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/utils";
import { contestApi, ownCertificatePath } from "../api";
import { contestDomains } from "../domains";
import type { ContestDomain, ContestEntry } from "../types";
import { ContestForm } from "./contest-form";
import { ContestProof, ContestSummary } from "./contest-summary";

const newestFirst = (a: ContestEntry, b: ContestEntry) => b.contest_date.localeCompare(a.contest_date) || b.id - a.id;
const actionClass = "min-h-9 text-sm font-semibold text-primary underline-offset-4 hover:underline";

function StatusBadge({ entry }: { entry: ContestEntry }) {
  if (entry.is_public) return <span className="ui-badge ui-badge-success">Published</span>;
  if (!entry.proof_url && !entry.certificate_kind) return <span className="ui-badge ui-badge-warning">Needs proof</span>;
  return <span className="ui-badge ui-badge-neutral">Private</span>;
}

export function ContestRecords({ domain }: { domain: ContestDomain }) {
  const { examples } = contestDomains[domain];
  const [entries, setEntries] = useState<ContestEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const addButton = useRef<HTMLButtonElement>(null);

  const load = useCallback(async () => {
    try {
      setEntries(await contestApi.list(domain));
      setError(null);
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, "Could not load your contests."));
    }
  }, [domain]);

  useEffect(() => {
    const timeout = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timeout);
  }, [load]);

  function store(saved: ContestEntry) {
    setEntries((current) => [...(current ?? []).filter(({ id }) => id !== saved.id), saved].sort(newestFirst));
  }

  function closeForm() {
    setEditing(null);
    window.setTimeout(() => addButton.current?.focus(), 0);
  }

  function handleSaved(saved: ContestEntry) {
    store(saved);
    closeForm();
    toast.success(saved.is_public ? "Contest saved and published on your profile." : "Contest saved privately.");
  }

  async function run(id: number, failure: string, action: () => Promise<void>) {
    if (busy !== null) return;
    setBusy(id);
    try { await action(); } catch (actionError) { toast.error(getApiErrorMessage(actionError, failure)); } finally { setBusy(null); }
  }

  const togglePublic = (entry: ContestEntry) => run(entry.id, "Could not change who sees this contest.", async () => {
    store(await contestApi.setPublic(entry.id, !entry.is_public));
    toast.success(entry.is_public ? "Removed from your profile." : "Published on your profile.");
  });

  function remove(entry: ContestEntry) {
    const file = entry.certificate_kind ? " Its certificate will be deleted too." : "";
    if (!window.confirm(`Delete “${entry.name}”?${file} This can't be undone.`)) return;
    void run(entry.id, "Could not delete this contest.", async () => {
      await contestApi.remove(entry.id);
      setEntries((current) => current?.filter(({ id }) => id !== entry.id) ?? null);
      toast.success("Contest deleted.");
      addButton.current?.focus();
    });
  }

  return (
    <section aria-labelledby="contest-records-heading" aria-busy={!entries && !error} className="min-w-0">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 id="contest-records-heading" className="font-display text-xl font-semibold tracking-[-0.02em]">Your contests</h2>
          <p className="mt-1 max-w-prose text-sm leading-6 text-sidebar-muted">Add {examples}.</p>
        </div>
        <button ref={addButton} type="button" onClick={() => setEditing("new")} disabled={!entries || editing !== null} className="ui-button ui-button-lg ui-button-primary">
          <Plus aria-hidden="true" className="size-4 shrink-0" />
          Add contest
        </button>
      </div>

      {error ? (
        <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-900 sm:px-4">
          <p>{error}</p>
          <button type="button" onClick={() => void load()} className="ui-button ui-button-sm ui-button-outline">Retry</button>
        </div>
      ) : null}
      {editing === "new" ? <div className="mb-5"><ContestForm domain={domain} entry={null} onSaved={handleSaved} onCancel={closeForm} /></div> : null}

      {!entries ? error ? null : <p role="status" className="rounded-xl border border-card-rule bg-panel px-4 py-5 text-sm text-sidebar-muted sm:px-6">Loading your contests…</p>
        : entries.length ? (
          <ul className="divide-y divide-card-rule overflow-hidden rounded-xl border border-card-rule bg-white">
            {entries.map((entry) => editing === entry.id ? (
              <li key={entry.id} className="p-3 sm:p-4"><ContestForm domain={domain} entry={entry} onSaved={handleSaved} onCancel={closeForm} /></li>
            ) : (
              <li key={entry.id} className="px-4 py-5 sm:px-6">
                <div className="flex items-start justify-between gap-3">
                  <ContestSummary entry={entry} />
                  <span className="shrink-0"><StatusBadge entry={entry} /></span>
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
                  <ContestProof entry={entry} certificatePath={ownCertificatePath(entry.id)} />
                  <div className="ml-auto flex flex-wrap items-center gap-x-4">
                    {entry.is_public || entry.proof_url || entry.certificate_kind ? (
                      <button type="button" disabled={busy !== null} onClick={() => void togglePublic(entry)} aria-label={`${entry.is_public ? "Hide" : "Publish"} ${entry.name}`} className={actionClass}>{entry.is_public ? "Hide from profile" : "Publish"}</button>
                    ) : null}
                    <button type="button" disabled={busy !== null || editing !== null} onClick={() => setEditing(entry.id)} aria-label={`Edit ${entry.name}`} className={actionClass}>
                      {entry.proof_url || entry.certificate_kind ? "Edit" : "Add proof or edit"}
                    </button>
                    <button type="button" disabled={busy !== null} onClick={() => remove(entry)} aria-label={`Delete ${entry.name}`} className="min-h-9 text-sm font-semibold text-rose-800 underline-offset-4 hover:underline">Delete</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : editing ? null : (
          <p className="rounded-xl border border-card-rule bg-panel px-4 py-6 text-sm leading-6 text-sidebar-muted sm:px-6">No contests yet. Contests with proof can appear on your public profile.</p>
        )}
    </section>
  );
}
