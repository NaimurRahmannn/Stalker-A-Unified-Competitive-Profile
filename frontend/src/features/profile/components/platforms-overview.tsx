import { ArrowUpRight, CircleCheck } from "lucide-react";
import type { PublicPlatformView } from "../view-model";
import { safeExternalUrl } from "./hackathons/safe-external-url";
import { ProfilePlatformLogo } from "./profile-platform-logo";

function PlatformRow({ platform, showStats }: { platform: PublicPlatformView; showStats: boolean }) {
  const profileUrl = safeExternalUrl(platform.profileUrl);
  const identity = (
    <>
      <ProfilePlatformLogo mark={platform.mark} slug={platform.slug} name={platform.name} size="sm" />
      <span className="min-w-0 flex-1">
        <span className="block break-words text-sm font-semibold">{platform.name}</span>
        <span className="mt-0.5 block break-words font-mono text-xs text-slate-600">{platform.handle}</span>
      </span>
    </>
  );
  const details = showStats ? [
    { label: platform.ratingLabel ?? "Rating", value: platform.rating },
    { label: "Activity", value: platform.solved },
  ].filter(({ value }) => value !== "—") : [];

  return (
    <li className="px-4 py-4">
      {profileUrl ? (
        <a
          href={profileUrl}
          target="_blank"
          rel="noreferrer"
          className="flex items-start gap-2.5 rounded-sm text-slate-900 underline-offset-4 hover:text-teal-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-800"
        >
          {identity}
          <ArrowUpRight aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-teal-800" />
        </a>
      ) : (
        <div className="flex items-start gap-2.5 text-slate-900">{identity}</div>
      )}
      <div className="mt-2.5 pl-[2.625rem]">
        {details.length ? (
          <dl className="space-y-1 text-xs leading-5">
            {details.map(({ label, value }) => (
              <div key={label} className="flex items-baseline justify-between gap-2">
                <dt className="text-slate-600">{label}</dt>
                <dd className="min-w-0 break-words text-right font-mono tabular-nums text-slate-900">{value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        <p className={`flex items-center gap-1 text-xs leading-5 ${details.length ? "mt-1.5" : ""} ${platform.handleValid ? "text-teal-800" : "text-slate-600"}`}>
          {platform.handleValid ? <CircleCheck aria-hidden="true" className="size-3.5 shrink-0" /> : null}
          {platform.handleValid ? "Validated" : "Not validated"}
        </p>
      </div>
    </li>
  );
}

export function PlatformsOverview({ platforms, competitivePlatformIds }: {
  platforms: PublicPlatformView[];
  competitivePlatformIds: ReadonlySet<number>;
}) {
  return (
    <section id="platforms" aria-labelledby="platforms-heading" className="scroll-mt-20 rounded-lg border border-slate-300 bg-white">
      <header className="flex items-baseline justify-between gap-2 border-b border-slate-200 px-4 py-3.5">
        <h2 id="platforms-heading" className="text-base font-semibold text-slate-950">Connected platforms</h2>
        <span aria-label={`${platforms.length} connected`} className="font-mono text-sm tabular-nums text-slate-600">{platforms.length}</span>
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
