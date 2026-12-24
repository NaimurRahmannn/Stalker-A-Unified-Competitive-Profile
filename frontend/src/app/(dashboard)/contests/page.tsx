import { DashboardShell } from "@/components/layout/dashboard-shell";
import { ContestsPageContent } from "@/features/dashboard/components/contests-page-content";

export default function ContestsPage() {
  return (
    <DashboardShell activeItem="contests">
      <ContestsPageContent />
    </DashboardShell>
  );
}
