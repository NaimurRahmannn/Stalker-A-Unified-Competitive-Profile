import type { FollowSummary } from "../follow-api";

const number = new Intl.NumberFormat("en");

export function FollowCounts({ follow }: { follow: FollowSummary }) {
  return (
    <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
      <span><strong className="font-semibold tabular-nums text-slate-950">{number.format(follow.followers)}</strong> {follow.followers === 1 ? "follower" : "followers"}</span>
      <span><strong className="font-semibold tabular-nums text-slate-950">{number.format(follow.following)}</strong> following</span>
    </p>
  );
}
