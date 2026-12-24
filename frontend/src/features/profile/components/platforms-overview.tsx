import { ArrowUpRight, CircleCheck, CircleDashed } from "lucide-react";
import type { PublicPlatformView } from "../view-model";
import { safeExternalUrl } from "./hackathons/safe-external-url";
import { ProfilePlatformLogo } from "./profile-platform-logo";

function PlatformRow({ platform, showStats }: { platform: PublicPlatformView; showStats: boolean }) {
  const profileUrl = safeExternalUrl(platform.profileUrl);
  const StatusIcon = platform.handleValid ? CircleCheck : CircleDashed;
  const identity = (
    <>
      <span aria-hidden="true" className="shrink-0">
        <ProfilePlatformLogo mark={platform.mark} slug={platform.slug} name={platform.name} size="sm" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block wrap-anywhere text-sm font-semibold leading-5">{platform.name}</span>
        <span className="block wrap-anywhere font-mono text-xs leading-5 text-slate-600">{platform.handle}</span>
      </span>
    </>
  );
  const details: Array<{ label: string; value: string; color?: string }> = showStats ? [
    { label: platform.ratingLabel ?? "Rating", value: platform.rating, color: platform.ratingColor },
    { label: "Activity", value: platform.solved },
  ].filter(({ value }) => value !== "—") : [];

  return (
    <li className="px-5 py-3.5">
      {profileUrl ? (
        <a
          href={profileUrl}
          target="_blank"
          rel="noreferrer"
          className="flex items-start gap-2 rounded-sm text-slate-950 underline-offset-4 hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          {identity}
          <ArrowUpRight aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
        </a>
      ) : (
        <div className="flex items-start gap-2 text-slate-950">{identity}</div>
      )}
      <div className="ml-10 mt-1.5">
        <p className={`flex items-center gap-1.5 text-xs leading-5 ${platform.handleValid ? "text-success" : "text-slate-600"}`}>
          <StatusIcon aria-hidden="true" className="size-3.5 shrink-0" />
          {platform.handleValid ? "Validated" : "Not validated"}
        </p>
        {details.length ? (
          <dl className="mt-2 space-y-1 border-t border-slate-200 pt-2 text-xs leading-5">
            {details.map(({ label, value, color }) => (
              <div key={label} className="flex items-baseline justify-between gap-2">
                <dt className="text-slate-600">{label}</dt>
                <dd className={`min-w-0 wrap-anywhere text-right font-mono tabular-nums ${color ? `font-semibold ${color}` : "text-slate-900"}`}>{value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
    </li>
  );
}

export function PlatformsOverview({ platforms, competitivePlatformIds }: {
  platforms: PublicPlatformView[];
  competitivePlatformIds: ReadonlySet<number>;
}) {
  return (
    <section id="platforms" aria-labelledby="platforms-heading" className="scroll-mt-20 rounded-xl border border-card-rule bg-white">
      <header className="flex items-baseline justify-between gap-2 rounded-t-[inherit] border-b border-card-rule bg-panel-strong px-5 py-3.5 text-slate-950">
        <h2 id="platforms-heading" className="font-display text-lg font-semibold tracking-[-0.02em]">Connected platforms</h2>
        <span className="font-mono text-sm tabular-nums">
          {platforms.length}<span className="sr-only"> {platforms.length === 1 ? "account" : "accounts"}</span>
        </span>
      </header>
      {platforms.length ? (
        <ul className="divide-y divide-slate-200">
          {platforms.map((platform) => (
            <PlatformRow key={platform.id} platform={platform} showStats={!competitivePlatformIds.has(platform.id)} />
          ))}
        </ul>
      ) : (
        <p className="px-4 py-5 text-sm leading-5 text-slate-600">No platforms connected yet.</p>
      )}
    </section>
  );
}
