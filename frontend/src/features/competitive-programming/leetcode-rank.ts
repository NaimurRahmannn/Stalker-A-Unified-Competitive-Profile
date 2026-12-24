const leetcodeRanks = [
  { name: "Guardian", topPercent: 5 },
  { name: "Knight", topPercent: 25 },
] as const;

export type LeetCodeRank = (typeof leetcodeRanks)[number];

/** Ranks by LeetCode's contest top percentage, where a lower number is better. */
export function leetcodeRank(topPercentage: number | null | undefined): LeetCodeRank | null {
  if (topPercentage == null || !Number.isFinite(topPercentage)) return null;
  return leetcodeRanks.find(({ topPercent }) => topPercentage <= topPercent) ?? null;
}
