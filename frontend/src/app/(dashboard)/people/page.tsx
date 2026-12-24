import { Suspense } from "react";
import { DashboardShell, PageBody, PageHeader } from "@/components/layout/dashboard-shell";
import { PeopleSearch } from "@/features/profile/components/people-search";

export default function PeoplePage() {
  return (
    <DashboardShell activeItem="people">
      <PageHeader title="Find" accent="people" />
      <PageBody>
        <Suspense>
          <PeopleSearch />
        </Suspense>
      </PageBody>
    </DashboardShell>
  );
}
