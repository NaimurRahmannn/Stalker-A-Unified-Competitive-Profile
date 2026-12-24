import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PageHeader } from "@/components/layout/dashboard-shell";

export function DashboardTopHeader({ username, loading = false }: { username?: string; loading?: boolean }) {
  const profileUsername = username?.trim();

  return (
    <PageHeader title="Competitive" accent="profile" busy={loading} wide>
      {loading ? (
        <div aria-hidden="true" className="h-11 w-44 rounded-lg border border-card-rule bg-white p-4 motion-safe:animate-pulse">
          <div className="h-full rounded bg-slate-200" />
        </div>
      ) : profileUsername ? (
        <Link href={`/profile/${encodeURIComponent(profileUsername)}`} className="ui-button ui-button-lg ui-button-secondary">
          View public profile
          <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
        </Link>
      ) : null}
    </PageHeader>
  );
}
