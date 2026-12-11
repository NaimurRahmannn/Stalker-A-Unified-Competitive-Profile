"use client";

import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import type { Project } from "../types";
import { VisibilityControl } from "./visibility-control";

function safeHref(value: string): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password ? value : null;
  } catch {
    return null;
  }
}

function ProjectLink({ href, label }: { href: string; label: string }) {
  const safe = safeHref(href);
  return safe ? (
    <a href={safe} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold underline decoration-sidebar-rule underline-offset-4 hover:decoration-sidebar-ink">
      {label}<ArrowUpRight aria-hidden="true" className="size-3 shrink-0 text-sidebar-muted" />
    </a>
  ) : null;
}

export function ProjectManagementCard({ project, onSaved, onEdit, onDelete, deleting, children }: {
  project: Project; onSaved: () => Promise<void>; onEdit: () => void; onDelete: () => void; deleting: boolean; children?: ReactNode;
}) {
  const manual = project.source === "manual";
  const updated = project.updated_at ? new Date(project.updated_at) : null;
  const related = project.related_hackathon_count ?? 0;

  return (
    <article className="min-w-0 px-2.5 py-4 sm:px-3">
      <div className="grid min-w-0 gap-3.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-5">
        <div className="min-w-0 space-y-2">
          <h3 className="text-base font-semibold leading-snug [overflow-wrap:anywhere]">{project.title}</h3>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs leading-5 text-sidebar-muted">
            <span>{manual ? "Manual" : "Devpost import"}</span>
            <span className={project.is_public ? "font-semibold text-[#44582a]" : undefined}>{project.is_public ? "Published" : "Private"}</span>
            <span>{related} related hackathon{related === 1 ? "" : "s"}</span>
            {updated && Number.isFinite(updated.getTime()) ? <span>Updated <time dateTime={project.updated_at}>{updated.toLocaleDateString()}</time></span> : null}
          </div>
          {project.description ? <p className="line-clamp-2 text-sm leading-5 text-sidebar-muted [overflow-wrap:anywhere]">{project.description}</p> : null}
          {project.technologies.length ? (
            <ul aria-label="Technologies" role="list" className="flex flex-wrap gap-1.5">
              {project.technologies.slice(0, 12).map((item, index) => (
                <li key={`${index}-${item}`} className="max-w-full border border-sidebar-rule bg-[#f5f5ef] px-1.5 py-0.5 font-mono text-[11px] text-sidebar-muted [overflow-wrap:anywhere]">{item}</li>
              ))}
              {project.technologies.length > 12 ? <li className="text-xs text-sidebar-muted">+{project.technologies.length - 12} more</li> : null}
            </ul>
          ) : null}
          {project.project_url || project.repository_url || project.demo_url ? (
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <ProjectLink href={project.project_url} label={manual ? "Project website" : "Devpost project"} />
              <ProjectLink href={project.repository_url} label="Repository" />
              <ProjectLink href={project.demo_url} label="Live demo" />
            </div>
          ) : null}
        </div>
        <div className="flex flex-wrap items-start gap-x-3 gap-y-1 text-xs font-semibold sm:max-w-48 sm:justify-end">
          <VisibilityControl kind="project" id={project.id} isPublic={project.is_public} onSaved={onSaved} />
          <button type="button" disabled={!manual} onClick={onEdit} className="min-h-9 hover:enabled:underline hover:enabled:underline-offset-4">Edit</button>
          <button type="button" disabled={!manual || deleting} onClick={onDelete} className="min-h-9 text-rose-800 hover:enabled:underline hover:enabled:underline-offset-4">{deleting ? "Deleting…" : "Delete"}</button>
        </div>
      </div>
      {children}
    </article>
  );
}
