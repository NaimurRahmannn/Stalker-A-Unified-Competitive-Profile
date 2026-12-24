import type { LucideIcon } from "lucide-react";
import type { LeetCodeRank } from "@/features/competitive-programming/leetcode-rank";

export type MetricAccent = "green" | "blue" | "purple" | "orange" | "cyan";
export type WidgetAccent = MetricAccent | "slate";

export type JourneyItem = {
  title: string;
  value: string;
  valueColor?: string;
  label: string;
  icon: LucideIcon;
  stats: Array<{
    value: string;
    label: string;
    color?: string;
    tier?: string | null;
    leetcodeRank?: LeetCodeRank | null;
  }>;
  platformMarks?: PlatformMark[];
  platformLabel?: string;
  note?: string;
  actionLabel?: string;
  actionHref?: string;
  isActionDisabled?: boolean;
  isPlaceholder?: boolean;
};

export type PlatformStatus = "Handle valid" | "Handle not validated" | "Team found" | "Team not validated" | "Linked";

export type PlatformMark =
  | "codeforces"
  | "ctftime"
  | "leetcode"
  | "atcoder"
  | "codechef"
  | "github"
  | "kaggle"
  | "devpost";

export type ConnectedPlatform = {
  id: number;
  name: string;
  handle: string;
  status: PlatformStatus;
  mark: PlatformMark | null;
  profileUrl: string;
};

export type RecentAchievement = {
  platform: string;
  title: string;
  time: string;
  icon: LucideIcon;
  accent: MetricAccent;
  badge?: string;
  description?: string;
};

export type ChecklistItem = {
  label: string;
  done: boolean;
};

export type NextStep = {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  accent: WidgetAccent;
};

export type StreakItem = {
  label: string;
  value: string;
  icon: LucideIcon;
  accent: MetricAccent;
};
