import type { CompetitivePlatformSummary } from "./types";

export type CompetitivePlatform = CompetitivePlatformSummary["platform"];

export const competitivePlatforms = {
  codeforces: { name: "Codeforces", logo: "/images/codeforces_logo.png" },
  atcoder: { name: "AtCoder", logo: "/images/atcoder_logo.png" },
  leetcode: { name: "LeetCode", logo: "/images/leetcode_logo.png" },
} as const satisfies Record<CompetitivePlatform, { name: string; logo: string }>;
