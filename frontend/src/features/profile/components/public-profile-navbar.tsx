"use client";

import Image from "next/image";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";

export function PublicProfileNavbar() {
  const { user, isLoading } = useAuth();
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
        <Link href="/" aria-label="STALKER home" className="flex min-h-11 shrink-0 items-center rounded-sm focus-visible:outline-teal-800">
          <Image
            src="/images/stalker_main_logo_lockup_transparent_generated.png"
            alt="STALKER"
            width={148}
            height={56}
            className="h-auto w-24 object-contain sm:w-32"
            preload
          />
        </Link>
        <nav aria-label="Profile navigation" className="flex items-center gap-2 text-sm font-medium sm:gap-5">
          <Link href="/" className="inline-flex min-h-11 items-center rounded-sm px-1 text-slate-700 underline-offset-4 hover:underline focus-visible:outline-teal-800">
            Explore
          </Link>
          {!isLoading ? (
            <Link
              href={user ? "/dashboard" : "/login"}
              className="inline-flex min-h-11 items-center rounded-md border border-slate-300 px-2.5 font-semibold text-teal-800 transition-colors hover:border-teal-700 hover:bg-teal-50 focus-visible:outline-teal-800 sm:px-3.5"
            >
              {user ? "Dashboard" : "Sign in"}
            </Link>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
