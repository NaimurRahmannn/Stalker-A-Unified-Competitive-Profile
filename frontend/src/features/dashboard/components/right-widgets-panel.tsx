import type { DashboardActivityStreak } from "../api";
import { ClistEventsCard } from "./clist-events-card";
import { StreakSummary } from "./streak-summary";

export function RightWidgetsPanel({ streak }: { streak?: DashboardActivityStreak }) {
  return (
    <div className="w-full space-y-8">
      <ClistEventsCard />
      <StreakSummary streak={streak} />
    </div>
  );
}
