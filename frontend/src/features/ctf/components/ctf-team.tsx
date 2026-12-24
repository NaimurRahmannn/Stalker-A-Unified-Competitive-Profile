import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { PlatformAccount } from "@/features/platforms/types";

export function CTFTeamIdentity({ account }: { account: PlatformAccount }) {
  const profile = account.ctf_team_profile;
  const label = `CTFtime team #${account.handle}`;

  return (
    <div className="flex min-w-0 max-w-full items-start gap-3 sm:gap-4">
      <Image src="/images/ctf_time.png" alt="" width={40} height={40} className="mt-0.5 size-10 shrink-0 object-contain sm:size-13" />
      <div className="min-w-0">
        <h2 className="font-display text-2xl font-semibold leading-tight tracking-[-0.03em] [overflow-wrap:anywhere] sm:text-[1.625rem]">
          {profile?.name || "CTFtime team"}
        </h2>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs leading-5 text-sidebar-muted">
          {account.profile_url ? (
            <a href={account.profile_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-mono underline decoration-sidebar-rule underline-offset-4 hover:text-sidebar-ink">
              {label}
              <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0" />
            </a>
          ) : <span className="font-mono">{label}</span>}
          {profile?.country ? <span className="[overflow-wrap:anywhere]">{profile.country}</span> : null}
        </div>
      </div>
    </div>
  );
}

export function CTFConnectState() {
  return (
    <section className="grid max-w-3xl min-w-0 gap-4 rounded-xl border border-card-rule bg-panel px-4 py-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:px-5">
      <div className="flex min-w-0 items-start gap-3">
        <Image src="/images/ctf_time.png" alt="" width={36} height={36} className="mt-0.5 size-9 shrink-0 object-contain" />
        <div>
          <h2 className="font-display text-xl font-semibold tracking-[-0.02em]">Connect a CTFtime team</h2>
          <p className="mt-1 text-sm leading-6 text-sidebar-muted">Add your team ID to track its rating and rankings by season.</p>
        </div>
      </div>
      <Link href="/platforms" className="inline-flex min-h-10 items-center gap-2 justify-self-start rounded-lg border border-card-rule bg-white px-3 text-xs font-semibold hover:border-primary sm:self-center sm:text-sm">
        Connect CTFtime
        <ArrowRight aria-hidden="true" className="size-3.5" />
      </Link>
    </section>
  );
}
