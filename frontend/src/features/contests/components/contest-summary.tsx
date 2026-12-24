import { ArrowUpRight, FileText } from "lucide-react";
import { openCertificate } from "../api";
import { contestTypeLabels, formatContestDate, formatContestRank } from "../domains";
import type { PublicContestEntry } from "../types";

const proofClass = "inline-flex min-h-8 items-center gap-1.5 rounded-sm text-sm font-semibold text-primary underline-offset-4 hover:underline";

export function ContestSummary({ entry, headingLevel: Heading = "h3" }: { entry: PublicContestEntry; headingLevel?: "h3" | "h4" }) {
  const event = [contestTypeLabels[entry.contest_type], entry.mode === "onsite" ? "Onsite" : "Online", formatContestDate(entry.contest_date)].join(" · ");
  const people = [entry.participation === "team" ? entry.team_name ? `Team ${entry.team_name}` : "Team" : "Solo", entry.organizer, entry.location].filter(Boolean).join(" · ");

  return (
    <div className="min-w-0 wrap-anywhere">
      <Heading className="text-base font-semibold leading-6 text-slate-950">{entry.name}</Heading>
      <p className="mt-0.5 text-xs leading-5 text-slate-600">{event}</p>
      <p className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className={entry.rank === null ? "text-sm font-medium text-slate-700" : "font-mono text-sm font-semibold tabular-nums text-slate-950"}>{formatContestRank(entry)}</span>
        {entry.award ? <span className="text-sm font-semibold text-primary">{entry.award}</span> : null}
      </p>
      <p className="mt-1 text-sm leading-5 text-slate-700">{people}</p>
      {entry.description ? <p className="mt-2 max-w-prose whitespace-pre-line text-sm leading-6 text-slate-700">{entry.description}</p> : null}
    </div>
  );
}

export function ContestProof({ entry, certificatePath }: { entry: PublicContestEntry; certificatePath: string }) {
  // The API only accepts http(s) links; this keeps any other scheme from becoming clickable.
  const link = /^https?:\/\//i.test(entry.proof_url) ? entry.proof_url : null;
  if (!link && !entry.certificate_kind) return null;

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      {entry.certificate_kind ? (
        <button type="button" onClick={() => void openCertificate(certificatePath)} aria-label={`View certificate for ${entry.name}`} className={proofClass}>
          <FileText aria-hidden="true" className="size-4 shrink-0" />
          View certificate
        </button>
      ) : null}
      {link ? (
        <a href={link} target="_blank" rel="noopener noreferrer nofollow" aria-label={`Open proof link for ${entry.name}`} className={proofClass}>
          Open proof link
          <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
        </a>
      ) : null}
    </div>
  );
}
