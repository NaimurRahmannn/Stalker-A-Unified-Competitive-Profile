import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function DashboardTopHeader({ username, loading = false }: { username?: string; loading?: boolean }) {
  const profileUsername = username?.trim();

  return (
    <header aria-busy={loading || undefined} className="flex min-w-0 flex-wrap items-center gap-x-6 gap-y-2 border-b border-slate-200 pb-4 sm:pb-5">
      <h1 className="min-w-0 grow basis-96 text-3xl font-semibold leading-tight tracking-[-0.04em] text-slate-950 sm:text-4xl">
        Competitive profile
      </h1>
      {loading ? (
        <div aria-hidden="true" className="flex h-11 w-36 items-center motion-safe:animate-pulse">
          <div className="h-3 w-full rounded bg-slate-200" />
        </div>
      ) : profileUsername ? (
        <Link
          href={`/profile/${encodeURIComponent(profileUsername)}`}
          className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-sm text-sm font-semibold text-teal-800 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-800"
        >
          View public profile
          <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
        </Link>
      ) : null}
    </header>
  );
}
