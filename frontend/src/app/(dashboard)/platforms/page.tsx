import { DashboardMobileNav } from "@/components/layout/dashboard-mobile-nav";
import { DashboardSidebar } from "@/components/layout/dashboard-sidebar";
import { PlatformsManager } from "@/features/platforms/components/platforms-manager";

export default function PlatformsPage() {
  return (
    <main className="min-h-screen bg-sidebar-surface text-sidebar-ink">
      <div className="mx-auto grid min-h-screen w-full grid-cols-1 overflow-x-clip lg:grid-cols-[256px_minmax(0,1fr)]">
        <aside className="hidden bg-sidebar-surface lg:sticky lg:top-0 lg:block lg:h-dvh lg:self-start lg:overflow-y-auto lg:overscroll-y-contain lg:[scrollbar-width:thin] lg:border-r lg:border-sidebar-rule">
          <DashboardSidebar activeItem="platforms" />
        </aside>

        <div className="min-w-0">
          <DashboardMobileNav activeItem="platforms" />
          <div className="mx-auto max-w-[76rem] px-4 pt-7 pb-10 sm:px-7 sm:pt-9 lg:px-9 lg:pt-12 xl:px-12">
            <PlatformsManager />
          </div>
        </div>
      </div>
    </main>
  );
}
