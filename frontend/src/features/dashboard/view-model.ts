import { leetcodeRank } from "@/features/competitive-programming/leetcode-rank";
import {
  BarChart3,
  Code2,
  Link2,
  RefreshCw,
  ShieldCheck,
  Trophy,
  Users,
} from "lucide-react";
import type {
  DashboardPlatform,
  DashboardResponse,
  DashboardUser,
} from "./api";
import type { CompetitiveOverviewSummary, CompetitivePlatformSummary } from "@/features/competitive-programming/types";
import type { Overview as HackathonOverview } from "@/features/hackathons/types";
import { ratingColorClass } from "@/features/competitive-programming/rating-colors";
import { formatTier } from "@/features/datathons/formatters";
import { kaggleTierColorClass } from "@/features/datathons/tier-colors";
import type { ContestDomain, ContestOverview } from "@/features/contests/types";
import type { KaggleOverviewResponse } from "@/features/datathons/types";
import { formatDashboardPlatformName, getPlatformMark } from "./data";
import type {
  ChecklistItem,
  ConnectedPlatform,
  JourneyItem,
  NextStep,
} from "./types";

type ProfileField = {
  label: string;
  value: string | null;
  nextStep: NextStep;
};

export type DashboardViewModel = {
  username: string;
  connectedPlatforms: ConnectedPlatform[];
  journeyItems: JourneyItem[];
  profileProgress: number;
  profileChecklist: ChecklistItem[];
  nextSteps: NextStep[];
};

function hasText(value: string | null): boolean {
  return value !== null && value.trim().length > 0;
}

function formatHandle(handle: string): string {
  return handle.startsWith("@") ? handle : `@${handle}`;
}

function formatNumber(value: number | null | undefined, fallback: string): string {
  return value == null ? fallback : new Intl.NumberFormat("en").format(value);
}

function isSupportedPlatform(platform: DashboardPlatform): boolean {
  return platform.platform === "codeforces" || platform.platform === "atcoder" || platform.platform === "leetcode";
}

function isManagedPlatform(platform: DashboardPlatform): boolean {
  return isSupportedPlatform(platform) || ["ctftime", "devpost", "dorahacks", "kaggle"].includes(platform.platform);
}

function pluralize(value: number, singular: string, plural = `${singular}s`) {
  return value === 1 ? singular : plural;
}

function getProfileFields(user: DashboardUser): ProfileField[] {
  return [
    {
      label: "Full name",
      value: user.full_name,
      nextStep: {
        title: "Add your full name",
        subtitle: "Make your public profile easier to recognize.",
        icon: Users,
        accent: "green",
      },
    },
    {
      label: "Bio",
      value: user.bio,
      nextStep: {
        title: "Add a short bio",
        subtitle: "Give visitors context about what you build.",
        icon: BarChart3,
        accent: "orange",
      },
    },
    {
      label: "Avatar",
      value: user.avatar,
      nextStep: {
        title: "Add an avatar",
        subtitle: "Personalize your Stalker profile.",
        icon: Users,
        accent: "blue",
      },
    },
    {
      label: "Country",
      value: user.country,
      nextStep: {
        title: "Add your country",
        subtitle: "Help people understand your background.",
        icon: Users,
        accent: "cyan",
      },
    },
    {
      label: "Institution",
      value: user.institution,
      nextStep: {
        title: "Add your institution",
        subtitle: "Show your school or organization.",
        icon: BarChart3,
        accent: "slate",
      },
    },
    {
      label: "GitHub link",
      value: user.github_url,
      nextStep: {
        title: "Add your GitHub",
        subtitle: "Connect your coding portfolio.",
        icon: Link2,
        accent: "slate",
      },
    },
    {
      label: "LinkedIn link",
      value: user.linkedin_url,
      nextStep: {
        title: "Add your LinkedIn",
        subtitle: "Connect your professional profile.",
        icon: Link2,
        accent: "blue",
      },
    },
  ];
}

function buildProfileCompletion(user: DashboardUser) {
  const fields = getProfileFields(user);
  const checklist = fields.map<ChecklistItem>((field) => ({
    label: field.label,
    done: hasText(field.value),
  }));
  const completedCount = checklist.filter((item) => item.done).length;
  const progress = Math.round((completedCount / fields.length) * 100);

  return { fields, checklist, progress };
}

function buildConnectedPlatforms(
  platforms: DashboardPlatform[],
): ConnectedPlatform[] {
  return platforms.filter(isManagedPlatform).map((platform) => ({
    id: platform.id,
    name: formatDashboardPlatformName(platform.platform),
    handle: platform.platform === "ctftime" ? `Team #${platform.handle}` : formatHandle(platform.handle),
    status: platform.platform === "devpost" || platform.platform === "dorahacks" || platform.platform === "kaggle"
      ? "Linked"
      : platform.platform === "ctftime"
      ? (platform.handle_validated ? "Team found" : "Team not validated")
      : (platform.handle_validated ? "Handle valid" : "Handle not validated"),
    mark: getPlatformMark(platform.platform),
    profileUrl: platform.profile_url,
  }));
}

function buildCompetitiveProgrammingJourney(
  platforms: CompetitivePlatformSummary[],
  summary: CompetitiveOverviewSummary,
): JourneyItem {
  const baseItem = {
    title: "Competitive Programming",
    icon: Code2,
    stats: [],
    platformMarks: ["codeforces", "atcoder", "leetcode"],
  } satisfies Pick<
    JourneyItem,
    "icon" | "stats" | "title" | "platformMarks"
  >;

  const connected = platforms.filter((platform) => platform.connected);
  if (connected.length === 0) {
    return {
      ...baseItem,
      value: "Not connected",
      label: "Platform status",
      actionLabel: "Connect Platform",
      actionHref: "/platforms",
      isPlaceholder: true,
    };
  }

  if (connected.every((platform) => platform.solved_count === null)) {
    return {
      ...baseItem,
      value: "Not synced",
      label: "Sync status",
      note: `${connected.length} competitive ${pluralize(connected.length, "platform")} connected`,
      actionLabel: "Manage Platform",
      actionHref: "/platforms",
      isPlaceholder: true,
    };
  }

  return {
    ...baseItem,
    value: `${formatNumber(summary.solved_count, "0")}${summary.solved_count_complete ? "" : "+"}`,
    label: summary.solved_count_complete ? "Problems Solved" : "Known Problems Solved",
    note: summary.solved_count_complete ? `${connected.length} active ${pluralize(connected.length, "platform")}` : "AtCoder history is still indexing.",
    stats: connected.flatMap((platform) => [
      { value: formatNumber(platform.rating, "Unrated"), color: ratingColorClass(platform.platform, platform.rating, platform.rank), label: `${platform.platform === "codeforces" ? "Codeforces" : platform.platform === "leetcode" ? "LeetCode" : "AtCoder"} rating` },
      platform.platform === "leetcode"
        ? { value: leetcodeRank(platform.contest_top_percentage)?.name ?? "Unranked", label: "LC rank", leetcodeRank: leetcodeRank(platform.contest_top_percentage) }
        : { value: platform.rank ?? "Unranked", color: ratingColorClass(platform.platform, platform.rating, platform.rank), label: `${platform.platform === "codeforces" ? "CF" : "AC"} rank` },
    ]),
    actionLabel: "View Programming Stats",
    actionHref: "/competitive-programming",
  };
}

const TIER_ORDER: Record<string, number> = {
  grandmaster: 5,
  master: 4,
  expert: 3,
  contributor: 2,
  novice: 1,
};

function parseTier(value: string | null | undefined): string | null {
  if (!value || value === "Not available") return null;
  const formatted = formatTier(value);
  return formatted === "Not available" ? null : formatted;
}

function buildDatathonJourneyItem(
  platforms: DashboardPlatform[],
  datathons?: KaggleOverviewResponse | null,
): JourneyItem {
  const account = platforms.find((platform) => platform.platform === "kaggle");
  const baseItem = {
    title: "Datathon / Data Science",
    icon: BarChart3,
    platformMarks: ["kaggle"],
    actionHref: "/datathon",
  } satisfies Pick<JourneyItem, "title" | "icon" | "platformMarks" | "actionHref">;

  if (!account) {
    return {
      ...baseItem,
      value: "Not connected",
      label: "Kaggle profile",
      actionLabel: "Connect Kaggle",
      isPlaceholder: true,
      stats: [],
    };
  }

  const summary = datathons?.summary;
  const anyManual = datathons?.manual_tracks && Object.values(datathons.manual_tracks).some(Boolean);
  const manual = datathons?.manual_tracks ?? { competitions: null, code: null, datasets: null };
  const tracks = datathons?.tracks ?? { competitions: null, code: null, datasets: null };

  const comp = manual.competitions ?? tracks.competitions;
  const code = manual.code ?? tracks.code;
  const datasets = manual.datasets ?? tracks.datasets;

  const compRank = comp?.global_rank ?? summary?.competitions_rank;
  const compTier = parseTier(comp?.tier) ?? parseTier(summary?.competitions_tier);
  const codeRank = code?.global_rank ?? summary?.code_rank;
  const codeTier = parseTier(code?.tier) ?? parseTier(summary?.code_tier);
  const datasetsRank = datasets?.global_rank ?? summary?.datasets_rank;
  const datasetsTier = parseTier(datasets?.tier) ?? parseTier(summary?.datasets_tier);

  const compGold = comp?.gold_medals ?? 0;
  const compSilver = comp?.silver_medals ?? 0;
  const compBronze = comp?.bronze_medals ?? 0;
  const codeGold = code?.gold_medals ?? 0;
  const codeSilver = code?.silver_medals ?? 0;
  const codeBronze = code?.bronze_medals ?? 0;
  const dataGold = datasets?.gold_medals ?? 0;
  const dataSilver = datasets?.silver_medals ?? 0;
  const dataBronze = datasets?.bronze_medals ?? 0;

  const totalGold = summary?.gold_medals ?? (compGold + codeGold + dataGold);
  const totalSilver = summary?.silver_medals ?? (compSilver + codeSilver + dataSilver);
  const totalBronze = summary?.bronze_medals ?? (compBronze + codeBronze + dataBronze);
  const totalMedals = summary?.total_medals ?? (totalGold + totalSilver + totalBronze);

  const trackEntries = [
    { track: "Competitions", short: "Comp", tier: compTier, rank: compRank },
    { track: "Code", short: "Code", tier: codeTier, rank: codeRank },
    { track: "Datasets", short: "Data", tier: datasetsTier, rank: datasetsRank },
  ];

  const bestTierEntry = trackEntries
    .filter((e) => e.tier)
    .sort((a, b) => (TIER_ORDER[b.tier!.toLowerCase()] ?? 0) - (TIER_ORDER[a.tier!.toLowerCase()] ?? 0))[0];

  const bestRankEntry = trackEntries
    .filter((e) => e.rank != null)
    .sort((a, b) => a.rank! - b.rank!)[0];

  const datathonStats = [
    {
      value: compRank ? `#${formatNumber(compRank, "Unranked")}` : (compTier ?? "Unranked"),
      color: compRank ? undefined : kaggleTierColorClass(compTier),
      label: "Competitions",
      tier: compTier,
    },
    {
      value: codeRank ? `#${formatNumber(codeRank, "Unranked")}` : (codeTier ?? "Unranked"),
      color: codeRank ? undefined : kaggleTierColorClass(codeTier),
      label: "Code",
      tier: codeTier,
    },
    {
      value: datasetsRank ? `#${formatNumber(datasetsRank, "Unranked")}` : (datasetsTier ?? "Unranked"),
      color: datasetsRank ? undefined : kaggleTierColorClass(datasetsTier),
      label: "Datasets",
      tier: datasetsTier,
    },
    {
      value: String(totalMedals),
      label: totalMedals > 0 && (totalGold > 0 || totalSilver > 0 || totalBronze > 0)
        ? `Medals (${totalGold}G · ${totalSilver}S · ${totalBronze}B)`
        : "Total medals",
    },
  ];

  const hasData = Boolean(
    summary?.has_data || compRank || compTier || codeRank || codeTier || datasetsRank || datasetsTier || totalMedals > 0
  );

  if (!hasData) {
    return {
      ...baseItem,
      value: "Unranked",
      label: "Kaggle Profile Linked",
      note: "Add your Competition, Code, and Dataset rankings.",
      actionLabel: "Enter Statistics",
      isPlaceholder: true,
      stats: datathonStats,
    };
  }

  let heroValue: string;
  let heroLabel: string;

  if (bestTierEntry) {
    heroValue = bestTierEntry.tier!;
    heroLabel = bestTierEntry.rank
      ? `${bestTierEntry.track} Rank #${formatNumber(bestTierEntry.rank, "Unranked")}`
      : `Kaggle ${bestTierEntry.track} Track`;
  } else if (bestRankEntry) {
    heroValue = `#${formatNumber(bestRankEntry.rank, "Unranked")}`;
    heroLabel = `${bestRankEntry.track} Global Rank`;
  } else if (totalMedals > 0) {
    heroValue = `${totalMedals} Medals`;
    heroLabel = "Kaggle Medals Earned";
  } else {
    heroValue = "Active";
    heroLabel = "Kaggle Data Science Profile";
  }

  return {
    ...baseItem,
    value: heroValue,
    valueColor: kaggleTierColorClass(bestTierEntry?.tier),
    label: heroLabel,
    note: anyManual ? "Self-reported Kaggle statistics" : "Collected Kaggle statistics",
    actionLabel: "View Datathon",
    isPlaceholder: false,
    stats: datathonStats,
  };
}

function buildCTFJourneyItem(platforms: DashboardPlatform[]): JourneyItem {
  const baseItem = {
    title: "CTF / Cybersecurity",
    icon: ShieldCheck,
    stats: [],
    platformMarks: ["ctftime"],
    actionHref: "/ctf",
  } satisfies Pick<JourneyItem, "title" | "icon" | "stats" | "platformMarks" | "actionHref">;
  const account = platforms.find((platform) => platform.platform === "ctftime");

  if (!account) {
    return {
      ...baseItem,
      value: "Not connected",
      label: "Team status",
      actionLabel: "Connect Team",
      actionHref: "/platforms",
      isPlaceholder: true,
    };
  }

  const profile = account.stats && "yearly_rankings" in account.stats
    ? account.stats
    : null;
  if (!profile) {
    return {
      ...baseItem,
      value: "Not synced",
      label: "Sync status",
      note: `Team #${account.handle} is connected`,
      actionLabel: "Manage CTF Team",
      isPlaceholder: true,
    };
  }

  const rankings = [...profile.yearly_rankings].sort((a, b) => b.year - a.year);
  const latest = rankings[0];
  if (!latest) {
    return {
      ...baseItem,
      value: "Team found",
      label: profile.name,
      note: "No yearly ranking is available for this team yet.",
      actionLabel: "View CTF Team",
      isPlaceholder: true,
    };
  }

  return {
    ...baseItem,
    value: latest.rating_points.toFixed(2),
    label: `${latest.year} Rating Points`,
    note: profile.name,
    stats: [
      { value: latest.global_rank === null ? "Unranked" : `#${latest.global_rank}`, label: "Global rank" },
      { value: latest.country_rank === null ? "Unranked" : `#${latest.country_rank}`, label: "Country rank" },
      { value: String(rankings.length), label: "Ranked years" },
      { value: latest.organizer_points.toFixed(2), label: "Organizer points" },
    ],
    actionLabel: "View CTF Rankings",
  };
}

function buildHackathonJourneyItem(overview: HackathonOverview): JourneyItem {
  const hasActivity = Object.values(overview).some((count) => count > 0);
  return {
    title: "Hackathon",
    icon: Trophy,
    platformMarks: ["devpost"],
    platformLabel: "Manual",
    value: String(overview.hackathons_attended),
    label: "Hackathons attended",
    stats: hasActivity ? [
      { value: String(overview.projects_submitted), label: "Projects submitted" },
      { value: String(overview.achievements_recorded), label: "Achievements recorded" },
      { value: String(overview.placements_recorded), label: "Placements recorded" },
    ] : [],
    actionLabel: hasActivity ? "View Hackathons" : "Add Hackathon",
    actionHref: "/hackathon",
  };
}

/** Contests the user added themselves, kept apart from the platform's own totals. */
function withContests(item: JourneyItem, domain: ContestDomain, contests?: ContestOverview): JourneyItem {
  const summary = contests?.[domain];
  if (!summary?.count) return item;
  return {
    ...item,
    stats: [
      ...item.stats,
      { value: formatNumber(summary.count, "0"), label: "Contests added" },
      ...(summary.best_rank === null ? [] : [{ value: `#${formatNumber(summary.best_rank, "")}`, label: "Best added rank" }]),
    ],
  };
}

function buildJourneyItems(
  platforms: DashboardPlatform[],
  competitivePlatforms: CompetitivePlatformSummary[],
  summary: CompetitiveOverviewSummary,
  hackathons: HackathonOverview,
  datathons?: KaggleOverviewResponse | null,
  contests?: ContestOverview,
): JourneyItem[] {
  return [
    withContests(buildCompetitiveProgrammingJourney(competitivePlatforms, summary), "competitive_programming", contests),
    withContests(buildCTFJourneyItem(platforms), "ctf", contests),
    buildHackathonJourneyItem(hackathons),
    withContests(buildDatathonJourneyItem(platforms, datathons), "datathon", contests),
  ];
}

function buildNextSteps(
  fields: ProfileField[],
  platforms: DashboardPlatform[],
): NextStep[] {
  const steps: NextStep[] = [];
  const competitiveAccounts = platforms.filter(isSupportedPlatform);

  if (competitiveAccounts.length === 0) {
    steps.push({
      title: "Connect a competitive platform",
      subtitle: "Add Codeforces, AtCoder, or LeetCode progress to the dashboard.",
      icon: Code2,
      accent: "green",
    });
  } else if (competitiveAccounts.some((platform) => !platform.stats)) {
    steps.push({
      title: "Sync competitive data",
      subtitle: "Load real stats for your connected account.",
      icon: RefreshCw,
      accent: "blue",
    });
  }

  if (competitiveAccounts.some((platform) => !platform.is_verified)) {
    steps.push({
      title: "Verify connected handles",
      subtitle: "Mark your linked platform accounts as trusted.",
      icon: ShieldCheck,
      accent: "blue",
    });
  }

  const missingProfileField = fields.find((field) => !hasText(field.value));

  if (missingProfileField) {
    steps.push(missingProfileField.nextStep);
  }

  return steps.slice(0, 4);
}

export function buildDashboardViewModel(
  dashboard: DashboardResponse,
): DashboardViewModel {
  const profileCompletion = buildProfileCompletion(dashboard.user);

  return {
    username: dashboard.user.username,
    connectedPlatforms: buildConnectedPlatforms(dashboard.platforms),
    journeyItems: buildJourneyItems(
      dashboard.platforms,
      dashboard.competitive_programming.platforms,
      dashboard.competitive_programming.summary,
      dashboard.hackathons,
      dashboard.datathons,
      dashboard.contests,
    ),
    profileProgress: profileCompletion.progress,
    profileChecklist: profileCompletion.checklist,
    nextSteps: buildNextSteps(profileCompletion.fields, dashboard.platforms),
  };
}
