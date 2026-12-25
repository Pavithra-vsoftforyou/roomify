import { Suspense } from "react";
import { RecentBookings, RecentBookingsSkeleton } from "@/components/dashboard/recent-bookings";
import { StatsOverview, StatsOverviewSkeleton } from "@/components/dashboard/stats-overview";
import { PageHeader } from "@/components/layout/page-header";

export default function DashboardPage() {
  return (
    <>
      <PageHeader title="Dashboard" description="An overview of your hotels, rooms and bookings." />
      <div className="space-y-6">
        <Suspense fallback={<StatsOverviewSkeleton />}>
          <StatsOverview />
        </Suspense>
        <Suspense fallback={<RecentBookingsSkeleton />}>
          <RecentBookings />
        </Suspense>
      </div>
    </>
  );
}
