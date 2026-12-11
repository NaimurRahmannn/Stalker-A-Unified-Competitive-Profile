import type { CompetitivePlatform } from "./platforms";

const colorClasses = {
  gray: "text-[#666666]",
  brown: "text-[#804000]",
  green: "text-[#008000]",
  cyan: "text-[#00796f]",
  blue: "text-blue-700",
  violet: "text-purple-700",
  yellow: "text-[#806600]",
  orange: "text-orange-700",
  red: "text-red-700",
};

type RatingBand = readonly [minimum: number, label: string, color: keyof typeof colorClasses];

const codeforcesBands: readonly RatingBand[] = [
  [3000, "legendary grandmaster", "red"],
  [2600, "international grandmaster", "red"],
  [2400, "grandmaster", "red"],
  [2300, "international master", "orange"],
  [2100, "master", "orange"],
  [1900, "candidate master", "violet"],
  [1600, "expert", "blue"],
  [1400, "specialist", "cyan"],
  [1200, "pupil", "green"],
  [0, "newbie", "gray"],
];

const atcoderBands: readonly RatingBand[] = [
  [2800, "red", "red"],
  [2400, "orange", "orange"],
  [2000, "yellow", "yellow"],
  [1600, "blue", "blue"],
  [1200, "cyan", "cyan"],
  [800, "green", "green"],
  [400, "brown", "brown"],
  [0, "gray", "gray"],
];

export function ratingColorClass(platform: CompetitivePlatform, rating: number | null, rank?: string | null) {
  if (platform === "leetcode" || rating === null || !Number.isFinite(rating)) return undefined;

  const bands = platform === "codeforces" ? codeforcesBands : atcoderBands;
  const label = rank?.trim().toLowerCase();
  const band = bands.find(([, name]) => name === label) ?? bands.find(([minimum]) => rating >= minimum);
  return band ? colorClasses[band[2]] : undefined;
}
