export type ContestDomain = "competitive_programming" | "ctf" | "datathon";

export type ContestType =
  | "icpc_world_finals" | "icpc_regional" | "iupc" | "meta_hacker_cup" | "final"
  | "national" | "university" | "company" | "conference" | "other";

/** What everyone who can open the profile may see. */
export type PublicContestEntry = {
  id: number;
  domain: ContestDomain;
  name: string;
  contest_type: ContestType;
  mode: "onsite" | "online";
  contest_date: string;
  rank: number | null;
  total_participants: number | null;
  participation: "solo" | "team";
  team_name: string;
  award: string;
  organizer: string;
  location: string;
  description: string;
  proof_url: string;
  certificate_kind: "pdf" | "image" | null;
};

export type ContestEntry = PublicContestEntry & { is_public: boolean; created_at: string; updated_at: string };

export type ContestOverview = Record<ContestDomain, { count: number; best_rank: number | null }>;
