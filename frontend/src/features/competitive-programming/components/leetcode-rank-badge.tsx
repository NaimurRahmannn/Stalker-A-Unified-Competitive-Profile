import { ChessKnight, Shield } from "lucide-react";
import type { LeetCodeRank } from "../leetcode-rank";

const rankStyles = {
  Guardian: { icon: Shield, color: "border-[#b9cdfb] bg-[#edf3ff] text-[#1d4fbf]" },
  Knight: { icon: ChessKnight, color: "border-[#a9dfd8] bg-[#eaf8f6] text-[#0b6b63]" },
};
const number = new Intl.NumberFormat("en");

export function LeetCodeRankBadge({ rank, className = "" }: { rank: LeetCodeRank | null; className?: string }) {
  if (!rank) return null;
  const { icon: Icon, color } = rankStyles[rank.name];

  return (
    <span
      title={`LeetCode ${rank.name}: about the top ${rank.topPercent}%, rated ${number.format(rank.minimumRating)} or higher`}
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-1.5 py-0.5 align-middle font-sans text-xs font-semibold leading-4 tracking-normal ${color} ${className}`}
    >
      <Icon aria-hidden="true" className="size-3.5 shrink-0" />
      {rank.name}
    </span>
  );
}
