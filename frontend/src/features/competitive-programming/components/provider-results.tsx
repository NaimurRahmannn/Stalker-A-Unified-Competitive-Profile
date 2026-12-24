import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight, RefreshCw } from "lucide-react";
import { formatRelativeTime } from "@/lib/utils";
import { competitivePlatforms, type CompetitivePlatform } from "../platforms";
import type { CodeforcesAnalyticsAccount } from "../types";

export const resultNumber = new Intl.NumberFormat("en");

type ProviderAccount = Pick<CodeforcesAnalyticsAccount, "handle" | "profile_url" | "handle_validated" | "ownership_verified" | "last_synced_at" | "can_sync">;

type Result = {
  label: string;
  value: string | number;
  note?: string;
  textColor?: string;
  badge?: ReactNode;
};

const actionClass = "inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-card-rule px-3 text-xs font-semibold text-sidebar-ink hover:border-primary hover:bg-panel disabled:hover:border-card-rule disabled:hover:bg-transparent";

export function ConnectProvider({ platform, description }: { platform: CompetitivePlatform; description: string }) {
  const { name } = competitivePlatforms[platform];

  return (
    <section className="rounded-xl border border-card-rule bg-panel px-4 py-6 sm:px-5">
      <h2 className="text-lg font-semibold">Connect {name}</h2>
      <p className="mt-1 max-w-prose text-sm leading-6 text-sidebar-muted">{description}</p>
      <Link href="/platforms" className={actionClass + " mt-4 bg-white"}>
        Connect {name}
        <ArrowUpRight aria-hidden="true" className="size-3.5" />
      </Link>
    </section>
  );
}

export function ProviderFacts({ items }: { items: Result[] }) {
  return (
    <dl className="divide-y divide-sidebar-rule overflow-hidden rounded-xl border border-card-rule px-4">
      {items.map(({ label, value, note }) => (
        <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2.5 text-xs">
          <dt className="text-sidebar-muted">{label}</dt>
          <dd className="max-w-full text-right font-mono tabular-nums [overflow-wrap:anywhere]">
            <span className="font-semibold">{value}</span>
            {note ? <span className="text-sidebar-muted"> · {note}</span> : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function ProviderResults({
  platform,
  account,
  metrics,
  details = [],
  initialCooldown,
  onSync,
  isSyncing,
  cooldownSeconds,
}: {
  platform: CompetitivePlatform;
  account: ProviderAccount;
  metrics: Result[] | null;
  details?: Result[];
  initialCooldown: number;
  onSync: () => void;
  isSyncing: boolean;
  cooldownSeconds: number;
}) {
  const { name, logo } = competitivePlatforms[platform];
  const blocked = !account.can_sync && initialCooldown === 0;
  const disabled = isSyncing || cooldownSeconds > 0 || blocked;
  const syncLabel = isSyncing
    ? `Syncing ${name}…`
    : cooldownSeconds > 0
      ? `Sync available in ${cooldownSeconds}s`
      : blocked
        ? "Sync unavailable"
        : metrics
          ? "Sync now"
          : "Run first sync";

  return (
    <section aria-label={`${name} account and results`}>
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4">
        <div className="flex min-w-0 items-start gap-3">
          <Image
            src={logo}
            alt=""
            width={32}
            height={32}
            className="mt-0.5 size-8 shrink-0 object-contain"
          />
          <div className="min-w-0">
            <h2 className="text-lg font-semibold leading-tight">{name}</h2>
            {account.profile_url ? (
              <a
                href={account.profile_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex max-w-full items-start gap-1 font-mono text-xs text-sidebar-muted underline decoration-sidebar-rule underline-offset-4 [overflow-wrap:anywhere] hover:text-sidebar-ink"
              >
                <span>@{account.handle}</span>
                <ArrowUpRight aria-hidden="true" className="size-3 shrink-0" />
              </a>
            ) : (
              <p className="mt-1 font-mono text-xs text-sidebar-muted [overflow-wrap:anywhere]">@{account.handle}</p>
            )}
            <p className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-sidebar-muted">
              <span>{account.handle_validated ? "Handle valid" : "Handle not validated"}</span>
              <span>{account.ownership_verified ? "Ownership verified" : "Ownership not verified"}</span>
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <button type="button" onClick={onSync} disabled={disabled} className={actionClass}>
            <RefreshCw aria-hidden="true" className={`size-3.5 ${isSyncing ? "animate-spin" : ""}`} />
            {syncLabel}
          </button>
          {account.last_synced_at ? (
            <span className="font-mono text-[11px] text-sidebar-muted">
              Synced <time dateTime={account.last_synced_at}>{formatRelativeTime(account.last_synced_at)}</time>
            </span>
          ) : <span className="font-mono text-[11px] text-sidebar-muted">Never synced</span>}
        </div>
      </div>
      {metrics ? (
        <>
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-card-rule bg-card-rule sm:grid-cols-4">
            {metrics.map(({ label, value, note, textColor, badge }) => (
              <div key={label} className="min-w-0 bg-panel px-3 py-3 sm:px-4 sm:py-4">
                <dt className="text-xs leading-5 text-sidebar-muted">{label}</dt>
                <dd className={`mt-1 font-display text-2xl font-medium leading-tight tracking-[-0.03em] [overflow-wrap:anywhere] sm:text-[1.75rem] ${textColor ?? ""}`}>
                  {value}
                  {note ? <span className={`mt-1 block font-sans text-xs font-normal capitalize ${textColor ?? "text-sidebar-muted"}`}>{note}</span> : null}
                  {badge ? <span className="mt-1.5 flex">{badge}</span> : null}
                </dd>
              </div>
            ))}
          </dl>
          {details.length > 0 ? (
            <dl className="flex flex-wrap gap-x-6 gap-y-2 border-b border-sidebar-rule py-3 text-xs">
              {details.map(({ label, value }) => (
                <div key={label} className="flex items-baseline gap-2">
                  <dt className="text-sidebar-muted">{label}</dt>
                  <dd className="font-mono font-medium tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </>
      ) : (
        <p className="rounded-xl border border-card-rule bg-panel px-4 py-4 text-sm text-sidebar-muted">
          {blocked ? "Results will appear after a successful sync." : "Run the first sync to load ratings, solved problems, and contest results."}
        </p>
      )}
    </section>
  );
}
