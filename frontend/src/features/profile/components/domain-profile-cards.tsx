import { ArrowUpRight, BarChart3, ShieldCheck, Trophy } from "lucide-react";
import type { DomainAccountView, DomainCardView } from "../view-model";
import { safeExternalUrl } from "./hackathons/safe-external-url";
import { ProfilePlatformLogo } from "./profile-platform-logo";

const domainIcons = {
  ctf: ShieldCheck,
  hackathon: Trophy,
  datathon: BarChart3,
};

function DomainAccount({ account }: { account: DomainAccountView }) {
  const profileUrl = safeExternalUrl(account.profileUrl);

  return (
    <li className="flex min-w-0 items-center gap-2">
      <ProfilePlatformLogo mark={account.mark} name={account.name} size="sm" />
      <div className="min-w-0">
        {profileUrl ? (
          <a
            href={profileUrl}
            target="_blank"
            rel="noreferrer"
            aria-label={`View ${account.name} Profile`}
            className="inline-flex items-center gap-1 rounded-sm text-sm font-semibold text-primary underline-offset-4 hover:underline"
          >
            {account.name}
            <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0" />
          </a>
        ) : <p className="text-sm font-semibold text-slate-900">{account.name}</p>}
        <p className="mt-0.5 break-words font-mono text-xs text-slate-600">{account.handle}</p>
      </div>
    </li>
  );
}

function DomainRecord({ card }: { card: DomainCardView }) {
  const Icon = domainIcons[card.key];
  const account = card.accounts[0];
  const metrics: NonNullable<DomainCardView["metrics"]> = card.metrics ?? (card.key === "ctf" && account
    ? [
        { label: "Rating", value: account.rating },
        { label: "Global rank", value: account.rank },
        { label: "Ranked years", value: account.contests },
      ]
    : []);
  const hasResults = metrics.some(({ value }) => value !== "\u2014" && value !== "0");

  return (
    <article className="grid items-center gap-4 px-4 py-5 sm:px-5 @min-[34rem]:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
      <div className="min-w-0">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-950">
          <Icon aria-hidden="true" className="size-4 shrink-0 text-primary" />
          {card.title}
        </h3>
        {card.accounts.length ? (
          <ul className="mt-3 grid gap-2">
            {card.accounts.map((item) => <DomainAccount key={item.id} account={item} />)}
          </ul>
        ) : null}
      </div>
      {hasResults ? (
        <dl className="grid grid-cols-3 gap-3 border-t border-slate-200 pt-3 @min-[34rem]:border-l @min-[34rem]:border-t-0 @min-[34rem]:pl-5 @min-[34rem]:pt-0">
          {metrics.map(({ label, value, color }) => (
            <div key={label} className="min-w-0">
              <dt className="text-xs leading-4 text-slate-600">{label}</dt>
              <dd className={`mt-1 break-words font-mono text-sm font-semibold tabular-nums ${color ?? "text-slate-950"}`}>{value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="text-sm text-slate-600">{account ? "No public results yet." : "No public accounts or results yet."}</p>
      )}
    </article>
  );
}

export function DomainProfileCards({ cards }: { cards: DomainCardView[] }) {
  return (
    <section id="domains" aria-labelledby="domains-heading" className="@container min-w-0 scroll-mt-20">
      <h2 id="domains-heading" className="font-display text-xl font-semibold tracking-[-0.02em] text-slate-950 sm:text-[1.375rem]">Other activity</h2>
      <div className="mt-3 divide-y divide-slate-200 overflow-hidden rounded-xl border border-card-rule bg-white">
        {cards.map((card) => <DomainRecord key={card.key} card={card} />)}
      </div>
    </section>
  );
}
