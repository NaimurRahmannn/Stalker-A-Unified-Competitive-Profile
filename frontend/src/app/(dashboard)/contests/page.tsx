import { DashboardSidebar } from "@/components/layout/dashboard-sidebar";
import { ContestsPageContent } from "@/features/dashboard/components/contests-page-content";

export default function ContestsPage() {
  return (
    <main className="min-h-screen bg-sidebar-surface text-sidebar-ink">
      <div className="mx-auto grid min-h-screen w-full grid-cols-1 overflow-x-clip lg:grid-cols-[256px_minmax(0,1fr)]">
        <aside className="hidden bg-sidebar-surface lg:sticky lg:top-0 lg:block lg:h-dvh lg:self-start lg:overflow-y-auto lg:overscroll-y-contain lg:[scrollbar-width:thin] lg:border-r lg:border-sidebar-rule">
          <DashboardSidebar activeItem="contests" />
        </aside>
        <ContestsPageContent />
      </div>
    </main>
  );
}
