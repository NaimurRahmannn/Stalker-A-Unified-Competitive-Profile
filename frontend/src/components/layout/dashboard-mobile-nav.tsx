"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Menu, X } from "lucide-react";
import {
  DashboardSidebar,
  type DashboardSidebarActiveItem,
} from "./dashboard-sidebar";

export function DashboardMobileNav({
  activeItem = "overview",
}: {
  activeItem?: DashboardSidebarActiveItem;
}) {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        return;
      }

      const dialog = dialogRef.current;
      if (event.key !== "Tab" || !dialog) return;

      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), [tabindex]"),
      ).filter((element) => element.tabIndex >= 0);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;

      const activeElement = document.activeElement;
      if (event.shiftKey && (activeElement === first || !dialog.contains(activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (activeElement === last || !dialog.contains(activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };

    const previousOverflow = document.body.style.overflow;
    const opener = openerRef.current;
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      opener?.focus({ preventScroll: true });
    };
  }, [open]);

  return (
    <div className="lg:hidden">
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-sidebar-rule bg-sidebar-surface px-4 py-2 sm:px-6">
        <button
          ref={openerRef}
          type="button"
          aria-label="Open menu"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => setOpen(true)}
          className="grid size-11 shrink-0 place-items-center rounded-md text-sidebar-ink hover:bg-sidebar-rule focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-ink"
        >
          <Menu className="size-5" aria-hidden="true" />
        </button>
        <Image
          src="/images/stalker_main_logo_lockup_transparent_generated.png"
          alt="STALKER"
          width={140}
          height={53}
          loading="eager"
          className="h-8 w-auto max-w-full object-contain brightness-65"
        />
      </header>

      {open ? (
        <div className="fixed inset-0 z-50" role="dialog" aria-label="Dashboard menu" aria-modal="true">
          <button
            type="button"
            aria-hidden="true"
            tabIndex={-1}
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-sidebar-ink/60"
          />

          <div ref={dialogRef} className="absolute inset-y-0 left-0 flex w-65 max-w-[85vw] flex-col overflow-y-auto overflow-x-hidden overscroll-y-contain border-r border-sidebar-rule bg-sidebar-surface shadow-xl">
            <button
              ref={closeRef}
              type="button"
              aria-label="Close menu"
              onClick={() => setOpen(false)}
              className="absolute right-3 top-3 z-10 grid size-11 place-items-center rounded-md text-sidebar-ink hover:bg-sidebar-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-ink"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
            <DashboardSidebar activeItem={activeItem} onNavigate={() => setOpen(false)} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
