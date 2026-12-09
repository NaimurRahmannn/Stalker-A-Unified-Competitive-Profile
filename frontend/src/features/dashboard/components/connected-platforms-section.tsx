import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, CircleAlert, CircleCheck, Link2, Plus } from "lucide-react";
import type { ReactNode } from "react";
import { platformLogoSrc } from "../data";
import type { ConnectedPlatform, PlatformStatus } from "../types";

const platformGrid = "grid grid-cols-1 gap-px bg-slate-200 @min-[34rem]:grid-cols-2 @min-[61rem]:grid-cols-3";
const statusStyles = {
  "Handle valid": { icon: CircleCheck, tone: "text-teal-800" },
  "Team found": { icon: CircleCheck, tone: "text-teal-800" },
  "Handle not validated": { icon: CircleAlert, tone: "text-amber-800" },
  "Team not validated": { icon: CircleAlert, tone: "text-amber-800" },
  Linked: { icon: Link2, tone: "text-slate-600" },
} satisfies Record<PlatformStatus, { icon: typeof CircleCheck; tone: string }>;

function PlatformRow({ platform }: { platform: ConnectedPlatform }) {
  const { icon: StatusIcon, tone } = statusStyles[platform.status];
  const identityClass = "flex min-h-11 min-w-0 items-start gap-3";
  const identity = (
    <>
      <span className="grid size-9 shrink-0 place-items-center rounded-md border border-slate-200 bg-white text-slate-500">
        {platform.mark ? (
          <Image src={platformLogoSrc[platform.mark]} alt="" width={24} height={24} className="size-6 object-contain" />
        ) : (
          <Link2 aria-hidden="true" className="size-4" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <span className="block wrap-anywhere text-sm font-semibold leading-5">{platform.name}</span>
        <span className="mt-0.5 block wrap-anywhere font-mono text-xs leading-5 text-slate-600">{platform.handle}</span>
      </div>
    </>
  );

  return (
    <li className="min-w-0 bg-white px-5 py-4">
      {platform.profileUrl ? (
        <a
          href={platform.profileUrl}
          target="_blank"
          rel="noreferrer"
          className={`${identityClass} rounded-sm text-slate-950 underline-offset-4 hover:text-teal-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-800`}
        >
          {identity}
          <ArrowUpRight aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-teal-800" />
        </a>
      ) : (
        <div className={`${identityClass} text-slate-950`}>{identity}</div>
      )}
      <p className={`mt-2 flex items-center gap-1.5 pl-12 text-xs font-medium leading-5 ${tone}`}>
        <StatusIcon aria-hidden="true" className="size-3.5 shrink-0" />
        {platform.status}
      </p>
    </li>
  );
}

function PlatformsPanel({ children, manage = false, loading = false }: {
  children: ReactNode;
  manage?: boolean;
  loading?: boolean;
}) {
  return (
    <section aria-labelledby="connected-platforms-heading" aria-busy={loading || undefined} className="@container overflow-hidden rounded-lg border border-slate-300 bg-white">
      <header className="flex min-h-13 flex-wrap items-center justify-between gap-x-3 bg-[#182a30] px-5 py-1 text-white">
        <h2 id="connected-platforms-heading" className="py-2 text-base font-semibold">Connected Platforms</h2>
        {manage ? (
          <Link
            href="/platforms"
            className="inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold text-teal-200 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-200"
          >
            <span>Manage<span className="sr-only @min-[28rem]:not-sr-only"> platforms</span></span>
            <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
          </Link>
        ) : null}
      </header>
      {children}
    </section>
  );
}

export function ConnectedPlatformsSection({ platforms }: { platforms: ConnectedPlatform[] }) {
  return (
    <PlatformsPanel manage={platforms.length > 0}>
      {platforms.length ? (
        <ul className={platformGrid}>
          {platforms.map((platform) => <PlatformRow key={platform.id} platform={platform} />)}
        </ul>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-5">
          <div className="flex min-w-0 items-start gap-3">
            <Link2 aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-teal-800" />
            <div>
              <p className="text-sm font-semibold text-slate-950">No platforms connected yet</p>
              <p className="mt-1 text-sm leading-5 text-slate-600">Link an account to track your results in STALKER.</p>
            </div>
          </div>
          <Link
            href="/platforms"
            className="inline-flex min-h-11 items-center gap-2 rounded-md border border-teal-800 px-3 text-sm font-semibold text-teal-800 hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
          >
            <Plus aria-hidden="true" className="size-4 shrink-0" />
            Add platform
          </Link>
        </div>
      )}
    </PlatformsPanel>
  );
}

export function ConnectedPlatformsSkeleton() {
  return (
    <PlatformsPanel loading>
      <div aria-hidden="true" className={platformGrid}>
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="flex gap-3 bg-white px-5 py-4">
            <div className="size-9 shrink-0 rounded-md bg-slate-200 motion-safe:animate-pulse" />
            <div className="motion-safe:animate-pulse">
              <div className="h-4 w-28 rounded bg-slate-200" />
              <div className="mt-2 h-3 w-20 rounded bg-slate-100" />
              <div className="mt-3 h-3 w-24 rounded bg-slate-100" />
            </div>
          </div>
        ))}
      </div>
    </PlatformsPanel>
  );
}
