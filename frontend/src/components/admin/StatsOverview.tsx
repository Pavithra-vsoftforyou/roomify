import { BedDouble, Building2, ClipboardList, DollarSign } from "lucide-react";
import { StatCard } from "@/components/admin/StatCard";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatMoney, formatNumber } from "@/lib/format";
import type { DashboardStats } from "@/types/admin";

const GRID_CLASSES = "grid grid-cols-2 gap-4 xl:grid-cols-4";

/** The four headline numbers, all from the database for the selected month or year. */
export function StatsOverview({ stats, periodLabel }: { stats: DashboardStats; periodLabel: string }) {
  const otherCurrencies = stats.revenueByCurrency.filter((item) => item.currency !== stats.currency);
  return (
    <dl className={GRID_CLASSES}>
      <StatCard label="Total hotels" value={stats.totalHotels} icon={Building2} detail={`Active at the end of ${periodLabel}`} />
      <StatCard label="Total rooms" value={stats.totalRooms} icon={BedDouble} detail={`Existing by the end of ${periodLabel} • ${formatNumber(stats.availableRoomsToday)} free tonight`} />
      <StatCard label="Total bookings" value={stats.totalBookings} icon={ClipboardList} detail={`Made in ${periodLabel}`} />
      <StatCard
        label="Total revenue"
        value={formatMoney(stats.totalRevenue, stats.currency)}
        icon={DollarSign}
        detail={otherCurrencies.length > 0 ? `+ ${otherCurrencies.map((item) => formatMoney(item.amount, item.currency)).join(", ")}` : `Booked in ${periodLabel}, excluding cancellations`}
      />
    </dl>
  );
}

export function StatsOverviewSkeleton() {
  return (
    <div role="status" aria-label="Loading totals" className={GRID_CLASSES}>
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="rounded-xl border border-line bg-surface p-5">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="mt-4 h-8 w-16" />
          <Skeleton className="mt-3 h-4 w-32" />
        </div>
      ))}
    </div>
  );
}
