const leetcodeRanks = [
  { name: "Guardian", minimumRating: 2124, topPercent: 5 },
  { name: "Knight", minimumRating: 1854, topPercent: 25 },
] as const;

export type LeetCodeRank = (typeof leetcodeRanks)[number];

/**
 * LeetCode moves these cut-offs as ratings change, so they are approximate.
 * The rating decides the rank: contest_top_percentage covers every contestant,
 * which is a wider group than the one LeetCode's badge percentages describe.
 */
export function leetcodeRank(rating: number | null | undefined): LeetCodeRank | null {
  if (rating == null || !Number.isFinite(rating)) return null;
  // Compare the rounded rating, because that is the number shown beside the badge.
  return leetcodeRanks.find(({ minimumRating }) => Math.round(rating) >= minimumRating) ?? null;
}
