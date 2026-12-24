// Kaggle's tier colors, matching KaggleTierIcon. All but Expert are darkened in
// the same hue so the name stays readable as small text on white.
const tierColorClasses: Record<string, string> = {
  novice: "text-[#1c7a50]",
  contributor: "text-[#00739a]",
  expert: "text-[#954c91]",
  master: "text-[#c23d0c]",
  grandmaster: "text-[#836800]",
};

export function kaggleTierColorClass(tier: string | null | undefined): string | undefined {
  return tier ? tierColorClasses[tier.trim().toLowerCase()] : undefined;
}
