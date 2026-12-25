import { BedDouble, Building2, CalendarCheck, DoorOpen } from "lucide-react";
import { connection } from "next/server";
import { ApiErrorNotice } from "@/components/ui/api-error-notice";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/ui/stat-card";
import { formatDate, formatNumber } from "@/lib/format";
import { getDashboardSummary } from "@/services/dashboard-service";

const GRID_CLASSES = "grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4";

export async function StatsOverview() {
  await connection(); // Always show live numbers, never ones saved at build time.
  const result = await getDashboardSummary();

  if (!result.ok) {
    return (
      <Card>
        <ApiErrorNotice title="Totals couldn't be loaded" code={result.code} />
      </Card>
    );
  }

  const { totalHotels, totalRooms, availableRooms, totalBookings, availabilityDate } = result.data;

  return (
    <dl className={GRID_CLASSES}>
      <StatCard label="Total hotels" value={totalHotels} icon={Building2} />
      <StatCard label="Total rooms" value={totalRooms} icon={BedDouble} />
      <StatCard
        label="Available rooms"
        value={availableRooms}
        total={totalRooms}
        detail={`of ${formatNumber(totalRooms)} on ${formatDate(availabilityDate)}`}
        icon={DoorOpen}
      />
      <StatCard label="Total bookings" value={totalBookings} icon={CalendarCheck} detail="All time, including cancelled" />
    </dl>
  );
}

export function StatsOverviewSkeleton() {
  return (
    <div role="status" aria-label="Loading totals" className={GRID_CLASSES}>
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="rounded-xl border border-line bg-surface p-4 sm:p-5">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="mt-4 h-8 w-16" />
          <Skeleton className="mt-4 h-4 w-32" />
        </div>
      ))}
    </div>
  );
}
