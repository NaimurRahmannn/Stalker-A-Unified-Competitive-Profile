import { DashboardShell } from "@/components/layout/dashboard-shell";
import { DashboardPageContent } from "@/features/dashboard/components/dashboard-page-content";
import styles from "./overview.module.css";

export default function DashboardPage() {
  return (
    <div className={styles.overview}>
      <DashboardShell activeItem="overview">
        <DashboardPageContent />
      </DashboardShell>
    </div>
  );
}
