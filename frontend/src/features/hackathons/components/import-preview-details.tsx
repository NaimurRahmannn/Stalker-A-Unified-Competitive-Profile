import type { DevpostPreview, ImportFieldChange } from "../types";

function valueText(value: ImportFieldChange["before"]): string {
  if (value == null || value === "") return "(empty)";
  return Array.isArray(value) ? value.join(", ") : value;
}

function Changes({ rows }: { rows: ImportFieldChange[] }) {
  if (!rows.length) return null;
  return (
    <dl className="mt-2 divide-y divide-sidebar-rule overflow-hidden rounded-xl border border-card-rule px-4 text-xs leading-5 text-sidebar-muted">
      {rows.map((row) => (
        <div key={row.field} className="grid min-w-0 gap-1 py-1.5 sm:grid-cols-[minmax(6rem,0.4fr)_minmax(0,1fr)]">
          <dt className="font-medium capitalize text-sidebar-ink">{row.field.replaceAll("_", " ")}</dt>
          <dd className="min-w-0 [overflow-wrap:anywhere]">
            <span className="sr-only">Before </span>{valueText(row.before)} <span aria-hidden="true">→</span>{" "}
            <span className="sr-only">After </span><strong className="font-medium text-sidebar-ink">{valueText(row.after)}</strong>{row.truncated ? " (preview shortened)" : ""}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function ImportPreviewDetails({ preview }: { preview: DevpostPreview }) {
  const counts = preview.action_counts;
  return (
    <div className="min-w-0 space-y-3">
      <div className="space-y-1 leading-5">
        <p className="mt-1 text-sm">{preview.projects_detected} projects · {preview.hackathons_detected} hackathons · {preview.submissions_detected} submissions</p>
        <p className="font-mono text-xs text-sidebar-muted tabular-nums">{counts.create} new · {counts.update} updated · {counts.unchanged} unchanged · {counts.protected} protected · {counts.conflict} conflicts</p>
      </div>
      {preview.potential_manual_duplicates > 0 && <p className="text-xs leading-5 text-sidebar-muted">{preview.potential_manual_duplicates} possible manual matches. Import keeps the records separate.</p>}
      {preview.conflicts.length > 0 && (
        <div role="alert" className="space-y-1 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs leading-5 text-rose-900">
          <p>{preview.conflicts.length} conflicts block import. Review the source identities and preview again after resolving them.</p>
          {preview.conflicts.slice(0, 5).map((row, index) => <p key={`${index}-${row.project_url}-${row.event_url}`} className="font-mono [overflow-wrap:anywhere]">{row.project_url || row.event_url}</p>)}
        </div>
      )}
      {preview.projects.length > 0 && (
        <div role="region" aria-label="Project changes" tabIndex={0} className="max-h-80 divide-y divide-sidebar-rule overflow-y-auto border-y border-sidebar-rule">
          {preview.projects.map((project) => (
            <details key={project.project_url} className="px-3 py-2.5" open={preview.projects.length === 1}>
              <summary className="cursor-pointer text-sm font-semibold leading-5 [overflow-wrap:anywhere]">
                {project.title} <span className="text-xs font-normal text-sidebar-muted">· {project.action}</span>
              </summary>
              <p className="mt-1 font-mono text-xs leading-5 text-sidebar-muted [overflow-wrap:anywhere]">{project.project_url}</p>
              {project.reason && <p className="mt-1 text-xs leading-5 text-amber-900 [overflow-wrap:anywhere]">{project.reason}</p>}
              <Changes rows={project.changes} />
              {project.possible_manual_projects?.map((manual) => (
                <p key={manual.id} className="mt-2 border-l border-sidebar-rule pl-2 text-xs leading-5 text-sidebar-muted [overflow-wrap:anywhere]">
                  <strong className="font-medium text-sidebar-ink">Possible manual project</strong> · {manual.title} (#{manual.id}) · {manual.reason}
                </p>
              ))}
              {project.submissions.map((submission) => (
                <div key={submission.event_url} className="mt-2 border-t border-sidebar-rule pt-2 text-xs leading-5 text-sidebar-muted [overflow-wrap:anywhere]">
                  <p className="font-medium text-sidebar-ink">{submission.event_name} <span className="font-normal text-sidebar-muted">· Event {submission.event_action}, participation {submission.participation_action}, submission {submission.action}</span></p>
                  {submission.event_reason && <p className="text-amber-900">{submission.event_reason}</p>}
                  {submission.reason && <p className="text-amber-900">{submission.reason}</p>}
                  <Changes rows={submission.event_changes ?? []} />
                  <Changes rows={submission.changes ?? []} />
                  {submission.possible_manual_events?.map((manual) => <p key={manual.id} className="mt-1">Possible manual event · {manual.name} (#{manual.id}) · {manual.reason}</p>)}
                </div>
              ))}
            </details>
          ))}
        </div>
      )}
    </div>
  );
}
