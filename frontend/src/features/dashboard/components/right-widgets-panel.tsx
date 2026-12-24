import type { DashboardActivityStreak } from "../api";
import { ClistEventsCard } from "./clist-events-card";
import { StreakSummary } from "./streak-summary";

export function RightWidgetsPanel({ streak }: { streak?: DashboardActivityStreak }) {
  return (
    <div className="grid min-w-0 items-start gap-8 md:grid-cols-2 xl:grid-cols-1">
      <ClistEventsCard />
      <StreakSummary streak={streak} />
    </div>
  );
}
