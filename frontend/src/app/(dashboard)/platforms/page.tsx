import { DashboardShell } from "@/components/layout/dashboard-shell";
import { PlatformsManager } from "@/features/platforms/components/platforms-manager";

export default function PlatformsPage() {
  return (
    <DashboardShell activeItem="platforms">
      <PlatformsManager />
    </DashboardShell>
  );
}
