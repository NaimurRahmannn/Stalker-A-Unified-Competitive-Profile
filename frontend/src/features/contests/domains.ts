import type { ContestDomain, ContestType, PublicContestEntry } from "./types";

export const contestTypeLabels: Record<ContestType, string> = {
  icpc_world_finals: "ICPC World Finals",
  icpc_regional: "ICPC Regional",
  iupc: "IUPC",
  meta_hacker_cup: "Meta Hacker Cup",
  final: "CTF final",
  national: "National contest",
  university: "University contest",
  company: "Company contest",
  conference: "Conference contest",
  other: "Other contest",
};

type DomainCopy = {
  label: string;
  types: readonly ContestType[];
  examples: string;
  namePlaceholder: string;
  descriptionHint: string;
};

export const contestDomains: Record<ContestDomain, DomainCopy> = {
  competitive_programming: {
    label: "Competitive programming",
    types: ["icpc_world_finals", "icpc_regional", "iupc", "meta_hacker_cup", "national", "university", "company", "other"],
    examples: "ICPC, IUPC, Meta Hacker Cup and other contests that your linked platforms don't cover",
    namePlaceholder: "ICPC Asia Dhaka Regional 2025",
    descriptionHint: "What did you contribute to the team? What was the most interesting problem you solved?",
  },
  ctf: {
    label: "CTF / Cybersecurity",
    types: ["final", "national", "university", "company", "conference", "other"],
    examples: "onsite finals, national and conference CTFs you played",
    namePlaceholder: "National Cyber Drill 2025",
    descriptionHint: "Which categories did you cover for the team? What was the most interesting challenge you solved?",
  },
  datathon: {
    label: "Datathon / Data Science",
    types: ["national", "university", "company", "conference", "other"],
    examples: "university, company and national datathons you joined",
    namePlaceholder: "National Datathon 2025",
    descriptionHint: "What did you build, how did you approach it, and what was your part in the team?",
  },
};

export const domainOrder = Object.keys(contestDomains) as ContestDomain[];

const number = new Intl.NumberFormat("en");
const dateFormat = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" });

export function formatContestDate(value: string): string {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : dateFormat.format(date);
}

export function formatContestRank({ rank, total_participants: total, participation }: Pick<PublicContestEntry, "rank" | "total_participants" | "participation">): string {
  const field = total === null ? null : `${number.format(total)} ${participation === "team" ? "teams" : "participants"}`;
  if (rank === null) return field ? `No official rank · ${field}` : "No official rank";
  return field ? `#${number.format(rank)} of ${field}` : `#${number.format(rank)}`;
}
