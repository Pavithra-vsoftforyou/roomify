import { CalendarDays, Users } from "lucide-react";
import { BookingStatusBadge } from "@/components/admin/BookingStatusBadge";
import { HOTEL_GRADIENTS, themeForSlug } from "@/components/hotel/gradients";
import { formatMoney, formatNights } from "@/lib/format";
import { formatParty } from "@/lib/search";
import type { BookingDetail } from "@/types/api";

interface BookingCardProps {
  booking: BookingDetail;
  /** Shown only for bookings that can still be cancelled. */
  onCancel?: (booking: BookingDetail) => void;
  isCancelling?: boolean;
}

/** One vertical card on the My Bookings grid. */
export function BookingCard({ booking, onCancel, isCancelling = false }: BookingCardProps) {
  return (
    <li className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface">
      <div aria-hidden className={`relative h-28 ${HOTEL_GRADIENTS[themeForSlug(booking.hotel.slug)]}`}>
        <span className="absolute top-3 right-3">
          <BookingStatusBadge status={booking.status} />
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="font-mono text-xs font-semibold text-gold-ink">{booking.reference}</p>
        <h3 className="mt-1 text-lg font-semibold">{booking.hotel.name}</h3>
        <p className="text-sm text-muted">
          {booking.roomType?.name ?? "Room"} • Room {booking.roomNumbers.join(", ")}
        </p>
        <dl className="mt-4 space-y-2 text-xs text-muted">
          <div className="flex items-center gap-2">
            <CalendarDays aria-hidden className="size-3.5 shrink-0 text-gold-ink" />
            <dt className="sr-only">Dates</dt>
            <dd>
              {booking.checkInDate} to {booking.checkOutDate} • {formatNights(booking.nights)}
            </dd>
          </div>
          <div className="flex items-center gap-2">
            <Users aria-hidden className="size-3.5 shrink-0 text-gold-ink" />
            <dt className="sr-only">Guests</dt>
            <dd>
              {formatParty(booking, { withRooms: true })} • {booking.guestName}
            </dd>
          </div>
        </dl>
        <div className="mt-auto flex items-end justify-between gap-3 border-t border-line pt-4 mt-5">
          <p>
            <span className="block text-[0.65rem] text-muted uppercase">Total</span>
            <span className="text-lg font-bold tabular-nums">{formatMoney(booking.totalAmount, booking.currency)}</span>
          </p>
          {onCancel && (
            <button
              type="button"
              onClick={() => onCancel(booking)}
              disabled={isCancelling}
              className="rounded-lg border border-negative/40 bg-surface px-3.5 py-2 text-sm font-medium text-negative hover:bg-negative-soft disabled:opacity-60"
            >
              {isCancelling ? "Cancelling…" : "Cancel Booking"}
            </button>
          )}
        </div>
      </div>
    </li>
  );
}
