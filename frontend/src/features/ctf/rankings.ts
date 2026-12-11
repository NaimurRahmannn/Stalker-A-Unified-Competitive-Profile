const pointsFormat = new Intl.NumberFormat("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const rankFormat = new Intl.NumberFormat("en");

export function formatCTFPoints(points: number) {
  return pointsFormat.format(points);
}

export function formatCTFRank(rank: number | null) {
  return rank === null ? "—" : `#${rankFormat.format(rank)}`;
}
