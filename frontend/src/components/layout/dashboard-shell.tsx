import type { ReactNode } from "react";
import { DashboardMobileNav } from "@/components/layout/dashboard-mobile-nav";
import { DashboardSidebar, type DashboardSidebarActiveItem } from "@/components/layout/dashboard-sidebar";

const gutters = "mx-auto w-full px-4 sm:px-7 lg:px-11";
const contentWidth = `${gutters} max-w-[67.5rem]`;
/** For pages with a right-hand column. Use it on both the header and the body so their edges line up. */
const wideWidth = `${gutters} max-w-[92rem]`;

export function DashboardShell({ activeItem, children }: { activeItem: DashboardSidebarActiveItem; children: ReactNode }) {
  return (
    <div className="grid min-h-screen w-full grid-cols-1 overflow-x-clip bg-sidebar-surface text-sidebar-ink lg:grid-cols-[272px_minmax(0,1fr)]">
      <aside className="hidden bg-sidebar-surface lg:sticky lg:top-0 lg:block lg:h-dvh lg:self-start lg:overflow-y-auto lg:overscroll-y-contain lg:[scrollbar-width:thin] lg:border-r lg:border-sidebar-rule">
        <DashboardSidebar activeItem={activeItem} />
      </aside>
      <div className="min-w-0">
        <DashboardMobileNav activeItem={activeItem} />
        <main>{children}</main>
      </div>
    </div>
  );
}

/** Page title over the homepage's wave lines. The accent is the part of the title shown in purple. */
export function PageHeader({ title, accent, busy = false, wide = false, children }: {
  title: string;
  accent?: string;
  busy?: boolean;
  wide?: boolean;
  children?: ReactNode;
}) {
  return (
    <header aria-busy={busy || undefined} className="relative isolate overflow-hidden border-b border-sidebar-rule">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-15 right-0 -z-10 h-75 w-155 max-w-full bg-[url('/images/scout/Page-Waves.svg')] bg-cover bg-center opacity-30 [mask-image:linear-gradient(90deg,transparent,black_70%)] sm:opacity-55"
      />
      <div className={`${wide ? wideWidth : contentWidth} flex flex-wrap items-center justify-between gap-x-6 gap-y-4 py-7 sm:py-9 lg:pt-13 lg:pb-10`}>
        <h1 className="min-w-0 font-display text-[2.125rem] font-normal leading-[1.12] tracking-[-0.03em] text-slate-950 sm:text-[2.75rem] lg:text-[3.125rem]">
          {title}{accent ? <> <span className="text-primary">{accent}</span></> : null}
        </h1>
        {children}
      </div>
    </header>
  );
}

export function PageBody({ wide = false, children }: { wide?: boolean; children: ReactNode }) {
  return <div className={`${wide ? wideWidth : contentWidth} pt-5 pb-12 sm:pt-7 lg:pb-18`}>{children}</div>;
}

export const tabListClass = "flex flex-wrap gap-x-5 border-b border-sidebar-rule sm:gap-x-7";
export const tabClass = "-mb-px min-h-11 border-b-2 border-transparent py-2 text-sm font-medium text-sidebar-muted hover:border-card-rule hover:text-primary focus-visible:outline-offset-1 aria-selected:border-primary aria-selected:font-semibold aria-selected:text-primary aria-pressed:border-primary aria-pressed:font-semibold aria-pressed:text-primary sm:min-h-12 sm:text-[0.9375rem]";
