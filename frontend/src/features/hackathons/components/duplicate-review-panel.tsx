"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { hackathonApi } from "../api";
import type { DuplicateReview, DuplicateReviewListing } from "../types";
import { getApiErrorMessage } from "@/lib/utils";

function RecordSummary({ label, record }: { label: string; record: DuplicateReview["manual"] }) {
  return (
    <div className="min-w-0 space-y-1 bg-panel p-3">
      <p className="font-mono text-[11px] text-sidebar-muted">{label}</p>
      <p className="text-sm font-semibold text-sidebar-ink [overflow-wrap:anywhere]">{record.title || record.name}</p>
      <p className="font-mono text-xs leading-5 text-sidebar-muted [overflow-wrap:anywhere]">{record.project_url || record.event_url || record.repository_url || "No primary URL"}</p>
      {record.is_public != null && <p className="text-xs text-sidebar-muted">{record.is_public ? "Published" : "Private"}</p>}
    </div>
  );
}

export function DuplicateReviewPanel({ refreshKey = 0 }: { refreshKey?: number }) {
  const [listing, setListing] = useState<DuplicateReviewListing | null>(null);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const serial = useRef(0);
  const invalidateRequests = useCallback(() => { serial.current += 1; }, []);
  const load = useCallback(async () => {
    const current = ++serial.current;
    const data = await hackathonApi.duplicateReviews(page);
    if (current === serial.current) { setListing(data); setError(""); setLoading(false); }
  }, [page]);
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => { void load().catch((cause) => { if (active) { setError(getApiErrorMessage(cause, "Could not load duplicate reviews.")); setLoading(false); } }); }, 0);
    return () => { active = false; invalidateRequests(); window.clearTimeout(timer); };
  }, [load, refreshKey, invalidateRequests]);

  const decide = async (row: DuplicateReview, decision: DuplicateReview["decision"]) => {
    const key = `${row.record_type}-${row.manual.id}-${row.imported.id}`;
    if (busy) return;
    setBusy(key); setError("");
    try {
      if (row.id) await hackathonApi.updateDuplicateReview(row.id, decision);
      else await hackathonApi.createDuplicateReview({ record_type: row.record_type, manual_id: row.manual.id,
        imported_id: row.imported.id, decision });
      await load();
    } catch (cause) { setError(getApiErrorMessage(cause, "Could not save duplicate review.")); }
    finally { setBusy(""); }
  };

  const candidateIds = new Set(listing?.candidates.map((row) => row.id).filter(Boolean));
  const rows = [...(listing?.candidates ?? []), ...(listing?.reviews.results ?? []).filter((row) => !candidateIds.has(row.id))];
  return (
    <section aria-labelledby="duplicate-review-heading" className="min-w-0">
      <h3 id="duplicate-review-heading" className="font-display text-xl font-semibold tracking-[-0.02em]">Possible duplicate review</h3>
      <p className="mt-1.5 text-xs leading-5 text-sidebar-muted">URL matches are suggestions. Marking records related does not merge, delete, publish, or verify either record.</p>
      {error && <p role="alert" className="mt-2 text-xs leading-5 text-rose-800 [overflow-wrap:anywhere]">{error} <button type="button" onClick={() => void load()} className="font-semibold underline">Retry</button></p>}
      {loading ? (
        <p role="status" className="mt-3 rounded-xl border border-card-rule px-4 py-3 text-sm text-sidebar-muted">Loading reviews…</p>
      ) : rows.length === 0 ? (
        <p className="mt-3 rounded-xl border border-card-rule px-4 py-3 text-sm text-sidebar-muted">No possible matches or saved reviews yet.</p>
      ) : (
        <div className="mt-3 divide-y divide-sidebar-rule overflow-hidden rounded-xl border border-card-rule px-4">
          {rows.map((row) => {
            const key = `${row.record_type}-${row.manual.id}-${row.imported.id}`;

            return (
              <article key={key} className="space-y-3 py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-xs leading-5">
                  <p className="font-semibold [overflow-wrap:anywhere]"><span className="capitalize">{row.record_type}</span> · {row.reason}</p>
                  <p className="font-mono capitalize text-sidebar-muted">{row.decision}</p>
                </div>
                <div className="grid gap-px overflow-hidden rounded-xl border border-card-rule bg-card-rule sm:grid-cols-2">
                  <RecordSummary label="Manual" record={row.manual} />
                  <RecordSummary label="Devpost import" record={row.imported} />
                </div>
                <div className="flex flex-wrap gap-2">
                  {([ ["related", "Mark related"], ["distinct", "Mark distinct"], ["unresolved", "Leave unresolved"] ] as const).map(([value, label]) => (
                    <button key={value} type="button" aria-pressed={row.decision === value} disabled={!!busy || row.decision === value} onClick={() => void decide(row, value)}
                      className="min-h-9 rounded-lg border border-card-rule px-3 text-xs font-semibold hover:border-primary hover:bg-panel disabled:opacity-45 aria-pressed:border-sidebar-ink aria-pressed:bg-panel">
                      {busy === key ? "Saving…" : label}
                    </button>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      )}
      {listing && (listing.reviews.next || listing.reviews.previous) && (
        <nav aria-label="Saved review pages" className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-sidebar-muted">
          <button type="button" disabled={!listing.reviews.previous || !!busy} onClick={() => setPage((current) => current - 1)} className="min-h-9 px-1 font-semibold text-sidebar-ink hover:underline disabled:opacity-45">Previous reviews</button>
          <span className="font-mono tabular-nums">Saved reviews page {page}</span>
          <button type="button" disabled={!listing.reviews.next || !!busy} onClick={() => setPage((current) => current + 1)} className="min-h-9 px-1 font-semibold text-sidebar-ink hover:underline disabled:opacity-45">Next reviews</button>
        </nav>
      )}
    </section>
  );
}
