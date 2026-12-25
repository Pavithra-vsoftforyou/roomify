"use client";

import { CalendarX2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { BookingCard } from "@/components/booking/BookingCard";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Notice } from "@/components/ui/Notice";
import { useToast } from "@/components/ui/Toast";
import type { BookingDetail } from "@/types/api";

/** The signed-in guest's bookings with a Cancel action that goes through the API. */
export function MyStaysList({ initialBookings }: { initialBookings: BookingDetail[] }) {
  const [bookings, setBookings] = useState(initialBookings);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<BookingDetail | null>(null);
  const { toast } = useToast();

  async function cancel(booking: BookingDetail) {
    setCancellingId(booking.id);
    try {
      const response = await fetch(`/api/backend/bookings/${encodeURIComponent(booking.id)}/cancel`, { method: "POST" });
      const body = (await response.json().catch(() => null)) as { data?: BookingDetail; error?: { message?: string } } | null;
      if (!response.ok || !body?.data) {
        toast(body?.error?.message ?? "The booking could not be cancelled", "negative");
        return;
      }
      const updated = body.data;
      setBookings((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setConfirming(null);
      toast(`Reservation ${booking.reference} cancelled`, "positive");
    } catch {
      toast("Could not reach the server", "negative");
    } finally {
      setCancellingId(null);
    }
  }

  if (bookings.length === 0) {
    return (
      <div className="rounded-xl border border-line bg-surface">
        <Notice
          icon={CalendarX2}
          title="No stays yet"
          action={
            <Link href="/properties" className="rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-white hover:bg-navy-soft">
              Find a hotel
            </Link>
          }
        >
          Reservations you make will show up here.
        </Notice>
      </div>
    );
  }

  return (
    <>
      <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {bookings.map((booking) => (
          <BookingCard key={booking.id} booking={booking} onCancel={booking.canCancel ? setConfirming : undefined} isCancelling={cancellingId === booking.id} />
        ))}
      </ul>
      <ConfirmDialog
        open={confirming !== null}
        title="Cancel this reservation?"
        confirmLabel="Cancel Booking"
        cancelLabel="Keep Booking"
        pending={confirming !== null && cancellingId === confirming.id}
        onCancel={() => setConfirming(null)}
        onConfirm={() => confirming && cancel(confirming)}
      >
        Reservation <span className="font-mono font-semibold text-ink">{confirming?.reference}</span> at {confirming?.hotel.name} will be cancelled and the room released. This can&apos;t be undone.
      </ConfirmDialog>
    </>
  );
}
