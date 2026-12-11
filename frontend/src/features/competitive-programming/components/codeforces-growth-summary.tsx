import type { CodeforcesSnapshot } from "../types";
import { ProviderFacts, resultNumber } from "./provider-results";

const signedNumber = new Intl.NumberFormat("en", { signDisplay: "exceptZero" });

export function CodeforcesGrowthSummary({ snapshots, historyCount }: {
  snapshots: CodeforcesSnapshot[];
  historyCount: number;
}) {
  const first = snapshots[0];
  const latest = snapshots.at(-1);
  const ratingGrowth = first && latest && first.rating !== null && latest.rating !== null ? latest.rating - first.rating : null;
  const solvedGrowth = first && latest ? latest.solved_count - first.solved_count : null;
  const items = [{ label: "Rated contests in history", value: resultNumber.format(historyCount) }];
  if (snapshots.length > 0) {
    items.push(
      { label: "Snapshots", value: resultNumber.format(snapshots.length) },
      { label: "Rating change", value: ratingGrowth === null ? "—" : signedNumber.format(ratingGrowth) },
      { label: "Problems solved change", value: solvedGrowth === null ? "—" : signedNumber.format(solvedGrowth) },
    );
  }

  return (
    <section>
      <h2 className="mb-3 text-base font-semibold">Growth tracking</h2>
      <ProviderFacts items={items} />
      {snapshots.length === 0 ? (
        <p className="mt-3 text-xs leading-5 text-sidebar-muted">Your first sync sets a baseline for future changes.</p>
      ) : null}
    </section>
  );
}
