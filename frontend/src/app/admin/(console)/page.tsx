import { Suspense } from "react";
import { BookingsChart } from "@/components/admin/charts/BookingsChart";
import { RevenueChart } from "@/components/admin/charts/RevenueChart";
import { ListError } from "@/components/admin/list/ListState";
import { PeriodFilter } from "@/components/admin/PeriodFilter";
import { StatsOverview, StatsOverviewSkeleton } from "@/components/admin/StatsOverview";
import { PageHeader } from "@/components/layout/PageHeader";
import { getDashboardStats } from "@/services/admin-service";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export default function OverviewPage({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Dashboard Overview" description="Live figures from your hospitality portfolio." />
          <StatsOverviewSkeleton />
        </>
      }
    >
      <Dashboard searchParams={searchParams} />
    </Suspense>
  );
}

async function Dashboard({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const result = await getDashboardStats(params);
  if (!result.ok) {
    return (
      <>
        <PageHeader title="Dashboard Overview" description="Live figures from your hospitality portfolio." />
        <ListError title="Statistics couldn't be loaded" failure={result} />
      </>
    );
  }
  const stats = result.data;
  const periodLabel = stats.month ? `${MONTHS[stats.month - 1]} ${stats.year}` : String(stats.year);
  const byUnit = stats.series.kind === "month" ? "month" : "day";

  return (
    <>
      <PageHeader
        title="Dashboard Overview"
        description={`Live figures for ${periodLabel}.`}
        action={<PeriodFilter year={stats.year} month={stats.month} years={stats.availableYears} />}
      />
      <div className="space-y-6">
        <StatsOverview stats={stats} periodLabel={periodLabel} />
        <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
          <section className="rounded-xl border border-line bg-surface p-5">
            <h2 className="font-semibold">Revenue by {byUnit}</h2>
            <p className="text-xs text-muted">Bookings made in {periodLabel}, by the {byUnit} they were made. Cancellations and no-shows excluded.</p>
            <div className="mt-4">
              <RevenueChart series={stats.series} currency={stats.currency} />
            </div>
          </section>
          <section className="rounded-xl border border-line bg-surface p-5">
            <h2 className="font-semibold">Bookings by {byUnit}</h2>
            <p className="text-xs text-muted">All bookings made in {periodLabel}, any status.</p>
            <div className="mt-4">
              <BookingsChart series={stats.series} />
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
