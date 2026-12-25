import { CalendarX2 } from "lucide-react";
import { connection } from "next/server";
import { BookingStatusBadge } from "@/components/dashboard/booking-status-badge";
import { ApiErrorNotice } from "@/components/ui/api-error-notice";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateRange, formatMoney } from "@/lib/format";
import { getRecentBookings } from "@/services/dashboard-service";
import type { RecentBooking } from "@/types/api";

const TITLE = "Recent bookings";

export async function RecentBookings() {
  await connection(); // Always show live bookings, never ones saved at build time.
  const result = await getRecentBookings();

  return (
    <Card title={TITLE}>
      {!result.ok ? (
        <ApiErrorNotice title="Bookings couldn't be loaded" code={result.code} />
      ) : result.data.length === 0 ? (
        <Notice icon={CalendarX2} title="No bookings yet">
          New bookings will appear here, with the most recent first.
        </Notice>
      ) : (
        <div className="@container">
          {/* Narrow containers get a list: a six-column table would need sideways scrolling. */}
          <div className="hidden @3xl:block">
            <BookingsTable bookings={result.data} />
          </div>
          <div className="@3xl:hidden">
            <BookingsList bookings={result.data} />
          </div>
        </div>
      )}
    </Card>
  );
}

const COLUMN_CLASSES = "px-5 py-3 font-medium";

function BookingsTable({ bookings }: { bookings: RecentBooking[] }) {
  return (
    <table className="w-full text-left text-sm">
      <caption className="sr-only">{TITLE}</caption>
      <thead className="border-b border-line text-muted">
        <tr>
          <th scope="col" className={COLUMN_CLASSES}>Guest</th>
          <th scope="col" className={COLUMN_CLASSES}>Hotel and room</th>
          <th scope="col" className={COLUMN_CLASSES}>Stay</th>
          <th scope="col" className={COLUMN_CLASSES}>Status</th>
          <th scope="col" className={`${COLUMN_CLASSES} text-right`}>Total</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {bookings.map((booking) => (
          <tr key={booking.id}>
            <th scope="row" className="px-5 py-3 font-medium">
              {booking.customerName}
              <span className="block text-xs font-normal text-muted">{booking.reference}</span>
            </th>
            <td className="px-5 py-3">
              {booking.hotelName}
              <span className="block text-xs text-muted">Room {booking.roomNumber}</span>
            </td>
            <td className="px-5 py-3 whitespace-nowrap">{formatDateRange(booking.checkInDate, booking.checkOutDate)}</td>
            <td className="px-5 py-3">
              <BookingStatusBadge status={booking.status} />
            </td>
            <td className="px-5 py-3 text-right whitespace-nowrap tabular-nums">
              {formatMoney(booking.totalAmount, booking.currency)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function BookingsList({ bookings }: { bookings: RecentBooking[] }) {
  return (
    <ul className="divide-y divide-line border-t border-line text-sm">
      {bookings.map((booking) => (
        <li key={booking.id} className="px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <p className="min-w-0 font-medium wrap-break-word">{booking.customerName}</p>
            <BookingStatusBadge status={booking.status} />
          </div>
          <p className="mt-1 text-muted">
            {booking.hotelName}, room {booking.roomNumber}
          </p>
          <div className="mt-1 flex flex-wrap justify-between gap-x-3">
            <span>{formatDateRange(booking.checkInDate, booking.checkOutDate)}</span>
            <span className="tabular-nums">{formatMoney(booking.totalAmount, booking.currency)}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function RecentBookingsSkeleton() {
  return (
    <Card title={TITLE}>
      <div role="status" aria-label="Loading recent bookings" className="space-y-5 px-5 pt-2 pb-6">
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} className="h-9 w-full" />
        ))}
      </div>
    </Card>
  );
}
