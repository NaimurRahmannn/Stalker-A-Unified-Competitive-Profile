"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { AxiosError } from "axios";
import { AlertCircle, SearchX } from "lucide-react";
import { PublicContestsSection } from "@/features/contests/components/public-contests-section";
import { getApiErrorMessage } from "@/lib/utils";
import { getPublicProfile } from "../api";
import type { PublicProfileResponse } from "../types";
import { buildPublicProfileViewModel } from "../view-model";
import { CompetitiveProgrammingSection } from "./competitive-programming-section";
import { DomainProfileCards } from "./domain-profile-cards";
import { PublicHackathonPortfolio } from "./hackathons/public-hackathon-portfolio";
import { PerformanceSummary } from "./performance-summary";
import { PlatformsOverview } from "./platforms-overview";
import { ProfileHero } from "./profile-hero";
import { PublicProfileFooter } from "./public-profile-footer";
import { PublicProfileNavbar } from "./public-profile-navbar";

const profileWidth = "mx-auto w-full max-w-[78rem] px-5 sm:px-8";
const profileColumns = "grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]";
const sectionLinks = [
  { label: "Programming", href: "#competitive" },
  { label: "Contests", href: "#contests" },
  { label: "Hackathons", href: "#hackathons" },
  { label: "Other activity", href: "#domains" },
  { label: "Platforms", href: "#platforms" },
];

function ProfilePageShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <PublicProfileNavbar />
      {children}
      <PublicProfileFooter />
    </div>
  );
}

function ProfileSectionNav({ hasContests }: { hasContests: boolean }) {
  const [active, setActive] = useState(sectionLinks[0].href);

  return (
    <nav aria-label="On this profile" className="border-b border-slate-200">
      <ul className="flex flex-wrap gap-x-5 sm:gap-x-7">
        {sectionLinks.filter(({ href }) => hasContests || href !== "#contests").map(({ label, href }) => (
          <li key={href}>
            <a
              href={href}
              aria-current={active === href ? "location" : undefined}
              onClick={() => setActive(href)}
              className="-mb-px inline-flex min-h-12 items-center border-b-2 border-transparent text-sm font-medium text-slate-700 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary aria-[current]:border-primary aria-[current]:font-semibold aria-[current]:text-primary sm:text-[0.9375rem]"
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function PublicProfileLoading() {
  return (
    <ProfilePageShell>
      <main className={`${profileWidth} flex-1 pb-12 pt-5 sm:pt-8`} aria-busy="true" aria-label="Public profile">
        <p role="status" className="sr-only">Loading profile</p>
        <div aria-hidden="true" className="motion-safe:animate-pulse">
          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center gap-3.5 px-4 py-5 sm:gap-5 sm:px-7 sm:py-6">
              <div className="size-18 shrink-0 rounded-full bg-slate-100 sm:size-24" />
              <div className="min-w-0 flex-1">
                <div className="h-7 w-4/5 max-w-60 rounded-md bg-slate-200 sm:h-9" />
                <div className="mt-2 h-3.5 w-1/2 max-w-32 rounded-sm bg-slate-100" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-4 border-t border-slate-200 px-4 py-4 sm:px-7 sm:py-5 md:grid-cols-4">
              {Array.from({ length: 4 }, (_, index) => (
                <div key={index}>
                  <div className="h-5 w-12 rounded-sm bg-slate-200" />
                  <div className="mt-1.5 h-3 w-4/5 max-w-36 rounded-sm bg-slate-100" />
                </div>
              ))}
            </div>
          </div>
          <div className="mb-6 mt-4 h-11 border-b border-slate-200 pt-3">
            <div className="h-4 w-2/3 max-w-96 rounded bg-slate-200" />
          </div>
          <div className={profileColumns}>
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <div className="h-5 w-48 rounded bg-slate-200" />
              {Array.from({ length: 3 }, (_, index) => (
                <div key={index} className="mt-5 h-9 border-t border-slate-200 pt-4">
                  <div className="h-4 w-3/4 rounded bg-slate-100" />
                </div>
              ))}
            </div>
            <div className="h-44 rounded-lg border border-slate-200 bg-white p-5">
              <div className="h-5 w-32 rounded bg-slate-200" />
              <div className="mt-4 h-4 w-36 rounded bg-slate-100" />
            </div>
          </div>
        </div>
      </main>
    </ProfilePageShell>
  );
}

function ProfileError({ notFound, message, onRetry }: { notFound: boolean; message: string; onRetry: () => void }) {
  const Icon = notFound ? SearchX : AlertCircle;

  return (
    <ProfilePageShell>
      <main className={`${profileWidth} grid flex-1 place-items-center py-16`}>
        <div className="w-full max-w-md rounded-xl border border-card-rule bg-white p-6 sm:p-8">
          <Icon aria-hidden="true" className="size-6 text-primary" />
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
            {notFound ? "Profile not found" : "Could not load profile"}
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            {notFound ? "This profile is unavailable or private." : message}
          </p>
          {!notFound ? (
            <button
              type="button"
              onClick={onRetry}
              className="ui-button ui-button-lg ui-button-primary mt-5"
            >
              Try again
            </button>
          ) : null}
        </div>
      </main>
    </ProfilePageShell>
  );
}

export function PublicProfilePageContent({ username }: { username: string }) {
  const [profile, setProfile] = useState<PublicProfileResponse | null>(null);
  const [loadedUsername, setLoadedUsername] = useState<string | null>(null);
  const [error, setError] = useState<{ message: string; notFound: boolean } | null>(null);
  const [failedUsername, setFailedUsername] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const invalidUsername = !username.trim();

  useEffect(() => {
    if (invalidUsername) return;

    let cancelled = false;
    void getPublicProfile(username)
      .then((data) => {
        if (cancelled) return;
        setProfile(data);
        setLoadedUsername(username);
        setError(null);
        setFailedUsername(null);
      })
      .catch((requestError: unknown) => {
        if (cancelled) return;
        setFailedUsername(username);
        setError({
          message: getApiErrorMessage(requestError, "The profile service is unavailable."),
          notFound: requestError instanceof AxiosError && requestError.response?.status === 404,
        });
      });

    return () => { cancelled = true; };
  }, [invalidUsername, username, version]);

  const view = useMemo(
    () => profile && loadedUsername === username ? buildPublicProfileViewModel(profile) : null,
    [profile, loadedUsername, username],
  );
  const currentError = failedUsername === username ? error : null;

  if (invalidUsername) return <ProfileError notFound message="A username is required." onRetry={() => undefined} />;
  if (!view) {
    if (!currentError) return <PublicProfileLoading />;
    return <ProfileError {...currentError} onRetry={() => { setError(null); setVersion((value) => value + 1); }} />;
  }

  const contests = profile?.contests ?? [];
  const overviewLabels = new Set(view.summaryMetrics.map((metric) => metric.label));
  const programmingMetrics = view.competitiveMetrics.filter((metric) => !overviewLabels.has(metric.label));
  const competitivePlatformIds = new Set(view.competitivePlatforms.map(({ id }) => id));

  return (
    <ProfilePageShell>
      <main className={`${profileWidth} flex-1 pb-12 pt-5 sm:pb-16 sm:pt-8`}>
        <ProfileHero hero={view.hero} follow={profile?.follow} metrics={view.summaryMetrics} onProfileUpdated={() => setVersion((value) => value + 1)} />
        <div className="mt-4">
          <ProfileSectionNav hasContests={contests.length > 0} />
        </div>
        <div className={`mt-6 ${profileColumns}`}>
          <div className="min-w-0 space-y-8">
            <CompetitiveProgrammingSection platforms={view.competitivePlatforms} metrics={programmingMetrics} />
            <PublicContestsSection username={username} contests={contests} />
            <PublicHackathonPortfolio key={username} username={username} />
            <DomainProfileCards cards={view.domainCards} />
          </div>
          <aside aria-label="Profile connections" className="min-w-0 space-y-6">
            <PlatformsOverview platforms={view.platforms} competitivePlatformIds={competitivePlatformIds} />
            <PerformanceSummary performance={view.performance} />
          </aside>
        </div>
      </main>
    </ProfilePageShell>
  );
}
