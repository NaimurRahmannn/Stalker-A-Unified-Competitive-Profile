"use client";

import Link from "next/link";
import { StalkerBrand } from "@/components/shared/stalker-brand";
import { useAuth } from "@/hooks/use-auth";

export function PublicProfileNavbar() {
  const { user, isLoading } = useAuth();
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-19 max-w-[78rem] items-center justify-between gap-3 px-5 sm:px-8">
        <Link href="/" aria-label="STALKER home" className="flex min-h-11 shrink-0 items-center rounded-sm focus-visible:outline-primary">
          <StalkerBrand />
        </Link>
        <nav aria-label="Profile navigation" className="flex items-center gap-2 text-sm font-medium sm:gap-5">
          <Link href="/" className="inline-flex min-h-11 items-center rounded-sm px-1 text-slate-700 underline-offset-4 hover:underline focus-visible:outline-primary">
            Explore
          </Link>
          {!isLoading ? (
            <Link
              href={user ? "/dashboard" : "/login"}
              className="ui-button ui-button-lg ui-button-secondary"
            >
              {user ? "Dashboard" : "Sign in"}
            </Link>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
