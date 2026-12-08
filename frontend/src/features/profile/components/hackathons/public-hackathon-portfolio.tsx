"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ArrowRight, ArrowUpRight, BadgeCheck, Trophy } from "lucide-react";
import Link from "next/link";
import { getApiErrorMessage } from "@/lib/utils";
import { verificationLabel } from "@/features/hackathons/verification";
import { getPublicHackathonPortfolio } from "../../api";
import type {
  PublicHackathonPortfolio as Portfolio,
  PublicHackathonAchievement,
  PublicHackathonParticipation,
  PublicHackathonProject,
  PublicPage,
} from "../../types";
import { safeExternalUrl } from "./safe-external-url";

type Collection = "projects" | "participations" | "achievements" | "submissions";
type Pages = Record<Collection, number>;
const firstPages: Pages = { projects: 1, participations: 1, achievements: 1, submissions: 1 };

function ExternalLinkItem({ href, children }: { href: string | null; children: ReactNode }) {
  const safe = safeExternalUrl(href);
  if (!safe) return null;

  return (
    <a
      href={safe}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-8 items-center gap-1 rounded-sm text-sm font-medium text-teal-800 underline-offset-4 hover:underline"
    >
      {children}
      <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0" />
    </a>
  );
}

function PortfolioPanel({ children, updating = false }: { children: ReactNode; updating?: boolean }) {
  return (
    <section id="hackathons" aria-labelledby="public-hackathons-title" className="@container min-w-0 scroll-mt-20 rounded-lg border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-t-[inherit] bg-[#182a30] px-5 py-4 text-white sm:px-6">
        <h2 id="public-hackathons-title" className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
          <Trophy aria-hidden="true" className="size-5 shrink-0 text-teal-200" />
          Hackathon portfolio
        </h2>
        {updating ? <span role="status" className="text-xs text-slate-200">Updating portfolio…</span> : null}
      </div>
      {children}
    </section>
  );
}

type PortfolioCollectionProps = {
  title: string;
  page: number;
  data: PublicPage<unknown>;
  onPage: (page: number) => void;
  disabled: boolean;
  children: ReactNode;
};

function PortfolioCollection({ title, page, data, onPage, disabled, children }: PortfolioCollectionProps) {
  if (!data.count) return null;

  return (
    <div className="border-t border-slate-200 px-5 pt-5 sm:px-6">
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      <div className="mt-1 divide-y divide-slate-200">{children}</div>
      {data.next || data.previous ? (
        <nav aria-label={`${title} pages`} className="flex items-center justify-between gap-2 border-t border-slate-200 py-3">
          <button type="button" disabled={disabled || !data.previous} onClick={() => onPage(page - 1)} className="ui-button ui-button-secondary ui-button-sm text-teal-800">Previous</button>
          <span className="text-center font-mono text-xs tabular-nums text-slate-600">Page {page}</span>
          <button type="button" disabled={disabled || !data.next} onClick={() => onPage(page + 1)} className="ui-button ui-button-secondary ui-button-sm text-teal-800">Next</button>
        </nav>
      ) : null}
    </div>
  );
}

function ProjectRow({ project, username }: { project: PublicHackathonProject; username: string }) {
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const image = safeExternalUrl(project.image_url);
  const hasImage = !!image && image !== failedImage;
  const links = [
    [project.project_url, "Project website"],
    [project.repository_url, "Repository"],
    [project.demo_url, "Live demo"],
    [project.video_url, "Video"],
  ] as const;
  const projectPath = `/profile/${encodeURIComponent(username)}/hackathons/projects/${project.id}`;

  return (
    <article className={`grid items-start gap-4 py-5 ${hasImage ? "@min-[34rem]:grid-cols-[9rem_minmax(0,1fr)]" : ""}`}>
      {hasImage ? (
        <div className="aspect-video overflow-hidden rounded-md border border-slate-200 bg-slate-50">
          {
            // User-supplied images can be hosted on any domain.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="" loading="lazy" onError={() => setFailedImage(image)} className="size-full object-cover" />
          }
        </div>
      ) : null}
      <div className="min-w-0">
        <h4 className="wrap-anywhere text-lg font-semibold leading-snug text-slate-950">
          <Link href={projectPath} className="inline-flex items-baseline gap-2 rounded-sm text-teal-900 underline-offset-4 hover:underline">
            {project.title}
            <ArrowRight aria-hidden="true" className="size-4 shrink-0 self-center" />
          </Link>
        </h4>
        {project.source === "devpost" ? <p className="mt-1 text-xs text-slate-600">Devpost project</p> : null}
        {project.description ? <p className="mt-2 line-clamp-2 wrap-anywhere text-sm leading-6 text-slate-700">{project.description}</p> : null}
        {project.technologies.length ? <p className="mt-2 wrap-anywhere font-mono text-xs text-slate-600">{project.technologies.join(" · ")}</p> : null}
        {project.associations.length ? <p className="mt-2 wrap-anywhere text-xs text-slate-600">Submitted to {project.associations.map((row) => row.event_name).join(", ")}</p> : null}
        <div className="flex flex-wrap gap-x-4 empty:hidden">
          {links.map(([href, label]) => <ExternalLinkItem key={label} href={href}>{label}</ExternalLinkItem>)}
        </div>
      </div>
    </article>
  );
}

function ParticipationRow({ participation }: { participation: PublicHackathonParticipation }) {
  const { event, status, team_name: team, role } = participation;
  const end = event.end_date && event.end_date !== event.start_date ? `to ${event.end_date}` : null;
  const eventDetails = [event.organizer, event.start_date, end].filter(Boolean).join(" · ");
  const entryDetails = [event.format.replaceAll("_", " "), status, team, role].filter(Boolean).join(" · ");

  return (
    <article className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 py-4">
      <div className="min-w-0 wrap-anywhere">
        <h4 className="font-semibold text-slate-900">{event.name}</h4>
        {eventDetails ? <p className="mt-1 text-xs text-slate-600">{eventDetails}</p> : null}
        <p className="mt-1 text-sm capitalize text-slate-700">{entryDetails}</p>
      </div>
      <ExternalLinkItem href={event.event_url}>Event website</ExternalLinkItem>
    </article>
  );
}

function AchievementRow({ achievement }: { achievement: PublicHackathonAchievement }) {
  const verified = achievement.verification_status === "verified";
  const rank = achievement.rank == null ? null : `Rank ${achievement.rank}`;
  const total = achievement.total_participants == null ? null : `${achievement.total_participants} participants`;
  const result = rank && achievement.total_participants != null ? `${rank} of ${achievement.total_participants}` : rank ?? total;
  const details = [achievement.achievement_type.replaceAll("_", " "), result].filter(Boolean).join(" · ");

  return (
    <article className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 py-4">
      <div className="min-w-0 flex-1 basis-52 wrap-anywhere">
        <h4 className="font-semibold text-slate-900">{achievement.title}</h4>
        <p className="mt-1 text-sm capitalize text-slate-600">{details}</p>
        {achievement.description ? <p className="mt-2 text-sm leading-6 text-slate-700">{achievement.description}</p> : null}
      </div>
      <p className={`inline-flex items-center gap-1.5 text-xs font-medium leading-6 ${verified ? "text-teal-800" : "text-slate-600"}`}>
        {verified ? <BadgeCheck aria-hidden="true" className="size-4" /> : null}
        {verificationLabel[achievement.verification_status]}
      </p>
    </article>
  );
}

export function PublicHackathonPortfolioContent({ portfolio, pages, onPage, username, loading = false }: {
  portfolio: Portfolio; pages: Pages; username: string; onPage: (collection: Collection, page: number) => void; loading?: boolean;
}) {
  const { summary, projects, participations, achievements, submissions } = portfolio;
  const noRecords = Object.values(summary).every((value) => value === 0);
  const counts = [
    ["Published projects", summary.published_projects],
    ["Participations", summary.public_participations],
    ["Achievements", summary.public_achievements],
    ["Verified", summary.verified_achievements],
  ] as const;

  return (
    <PortfolioPanel updating={loading}>
      {noRecords ? <p className="px-5 py-6 text-sm text-slate-600 sm:px-6">No Hackathon work has been published yet.</p> : (
        <dl className="grid grid-cols-2 gap-px bg-slate-200 @min-[32rem]:grid-cols-4">
          {counts.map(([label, count]) => (
            <div key={label} className="flex min-w-0 flex-col gap-1 bg-slate-50 px-5 py-3.5 sm:px-6">
              <dt className="text-xs font-medium leading-5 text-slate-600">{label}</dt>
              <dd className="font-mono text-xl font-semibold tabular-nums text-slate-950">{count}</dd>
            </div>
          ))}
        </dl>
      )}

      <PortfolioCollection title="Published projects" page={pages.projects} data={projects} disabled={loading} onPage={(page) => onPage("projects", page)}>
        {projects.results.map((project) => <ProjectRow key={project.id} project={project} username={username} />)}
      </PortfolioCollection>

      <PortfolioCollection title="Achievements" page={pages.achievements} data={achievements} disabled={loading} onPage={(page) => onPage("achievements", page)}>
        {achievements.results.map((achievement) => <AchievementRow key={achievement.id} achievement={achievement} />)}
      </PortfolioCollection>

      <PortfolioCollection title="Participations" page={pages.participations} data={participations} disabled={loading} onPage={(page) => onPage("participations", page)}>
        {participations.results.map((participation) => <ParticipationRow key={participation.id} participation={participation} />)}
      </PortfolioCollection>

      <PortfolioCollection title="Submitted work" page={pages.submissions} data={submissions} disabled={loading} onPage={(page) => onPage("submissions", page)}>
        {submissions.results.map((submission) => (
          <article key={submission.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 py-4">
            <div className="min-w-0 wrap-anywhere">
              <h4 className="font-semibold text-slate-900">{submission.project_title}</h4>
              <p className="mt-1 text-sm text-slate-600">{submission.event_name}</p>
            </div>
            <ExternalLinkItem href={submission.submission_url}>View submission</ExternalLinkItem>
          </article>
        ))}
      </PortfolioCollection>
    </PortfolioPanel>
  );
}

export function PublicHackathonPortfolio({ username }: { username: string }) {
  const [pages, setPages] = useState<Pages>(firstPages);
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let active = true;
    void getPublicHackathonPortfolio(username, pages).then((data) => { if (active) { setPortfolio(data); setError(""); } })
      .catch((cause) => { if (active) setError(getApiErrorMessage(cause, "Could not load Hackathon portfolio.")); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [username, pages, version]);
  const onPage = (collection: Collection, page: number) => { setLoading(true); setPages((current) => ({ ...current, [collection]: page })); };
  const retry = () => { setLoading(true); setError(""); setVersion((value) => value + 1); };

  if (!portfolio) {
    return (
      <PortfolioPanel>
        {loading ? (
          <p role="status" className="px-5 py-6 text-sm text-slate-600 sm:px-6">Loading hackathon portfolio…</p>
        ) : (
          <div className="px-5 py-6 sm:px-6">
            <p role="alert" className="text-sm text-rose-700">{error}</p>
            <button type="button" onClick={retry} className="ui-button ui-button-secondary ui-button-sm mt-3 text-teal-800">Retry portfolio</button>
          </div>
        )}
      </PortfolioPanel>
    );
  }

  return (
    <div>
      {error ? (
        <div role="alert" className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <p>{error}</p>
          <button type="button" onClick={retry} className="ui-button ui-button-secondary ui-button-sm">Retry</button>
        </div>
      ) : null}
      <PublicHackathonPortfolioContent portfolio={portfolio} pages={pages} username={username} onPage={onPage} loading={loading} />
    </div>
  );
}
