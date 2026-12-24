import type { CompetitivePlatform } from "./platforms";

// Each platform's own rank colors. Shades that are too light to read as small
// text on white (gray, cyan, yellow, orange and red) are darkened in the same hue.
const codeforcesColors = {
  gray: "text-[#6b6b6b]",
  green: "text-[#008000]",
  cyan: "text-[#027a73]",
  blue: "text-[#0000ff]",
  violet: "text-[#aa00aa]",
  orange: "text-[#ad5600]",
  red: "text-[#d90000]",
};

const atcoderColors = {
  gray: "text-[#6b6b6b]",
  brown: "text-[#804000]",
  green: "text-[#008000]",
  cyan: "text-[#007a7a]",
  blue: "text-[#0000ff]",
  yellow: "text-[#737300]",
  orange: "text-[#ad5600]",
  red: "text-[#d90000]",
};

type RatingBand<Color> = readonly [minimum: number, label: string, color: Color];

const codeforcesBands: readonly RatingBand<keyof typeof codeforcesColors>[] = [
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

const atcoderBands: readonly RatingBand<keyof typeof atcoderColors>[] = [
  [2800, "red", "red"],
  [2400, "orange", "orange"],
  [2000, "yellow", "yellow"],
  [1600, "blue", "blue"],
  [1200, "cyan", "cyan"],
  [800, "green", "green"],
  [400, "brown", "brown"],
  [0, "gray", "gray"],
];

function findBand<Color>(bands: readonly RatingBand<Color>[], rating: number, rank?: string | null) {
  const label = rank?.trim().toLowerCase();
  return bands.find(([, name]) => name === label) ?? bands.find(([minimum]) => rating >= minimum);
}

export function ratingColorClass(platform: CompetitivePlatform, rating: number | null, rank?: string | null) {
  if (platform === "leetcode" || rating === null || !Number.isFinite(rating)) return undefined;

  if (platform === "codeforces") {
    const band = findBand(codeforcesBands, rating, rank);
    return band && codeforcesColors[band[2]];
  }
  const band = findBand(atcoderBands, rating, rank);
  return band && atcoderColors[band[2]];
}
