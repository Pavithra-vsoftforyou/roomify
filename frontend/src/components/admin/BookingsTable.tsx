"use client";

import { CalendarX2 } from "lucide-react";
import { BookingStatusBadge } from "@/components/admin/BookingStatusBadge";
import { EmptyRows } from "@/components/admin/list/ListState";
import { Pagination } from "@/components/admin/list/Pagination";
import { SortableTh } from "@/components/admin/list/SortableTh";
import { TableCard, Td } from "@/components/ui/Table";
import { formatDate, formatMoney, formatNights } from "@/lib/format";
import type { AdminBooking, PageMeta } from "@/types/admin";

const COLUMNS = 7;

export function BookingsTable({ rows, meta }: { rows: AdminBooking[]; meta: PageMeta }) {
  return (
    <TableCard caption="Bookings">
      <thead>
        <tr>
          <SortableTh field="reference" activeSort={meta.sort} activeDir={meta.dir}>Booking ID</SortableTh>
          <SortableTh field="customer" activeSort={meta.sort} activeDir={meta.dir}>Guest</SortableTh>
          <SortableTh field="hotel" activeSort={meta.sort} activeDir={meta.dir}>Hotel &amp; room</SortableTh>
          <SortableTh field="checkInDate" activeSort={meta.sort} activeDir={meta.dir}>Dates</SortableTh>
          <SortableTh field="totalAmount" activeSort={meta.sort} activeDir={meta.dir}>Amount</SortableTh>
          <SortableTh field="status" activeSort={meta.sort} activeDir={meta.dir}>Status</SortableTh>
          <SortableTh field="createdAt" activeSort={meta.sort} activeDir={meta.dir}>Booked on</SortableTh>
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {rows.length === 0 && (
          <EmptyRows icon={CalendarX2} title="No bookings match" colSpan={COLUMNS}>Change or clear the filters to see more bookings.</EmptyRows>
        )}
        {rows.map((booking) => (
          <tr key={booking.id}>
            <Td className="font-mono font-semibold">{booking.reference}</Td>
            <Td>
              <span className="font-medium">{booking.customerName}</span>
              <span className="block text-xs text-muted">{booking.customerEmail}</span>
            </Td>
            <Td>
              {booking.hotel.name}
              <span className="block text-xs text-muted">
                {booking.roomNumbers.length > 0 ? `Room ${booking.roomNumbers.join(", ")}` : "Rooms released"}
                {booking.roomTypeName && ` • ${booking.roomTypeName}`}
              </span>
            </Td>
            <Td className="whitespace-nowrap">
              {formatDate(booking.checkInDate)} → {formatDate(booking.checkOutDate)}
              <span className="block text-xs text-muted">{formatNights(booking.nights)} • {booking.adults + booking.children} guests</span>
            </Td>
            <Td className="font-semibold tabular-nums whitespace-nowrap">{formatMoney(booking.totalAmount, booking.currency)}</Td>
            <Td><BookingStatusBadge status={booking.status} /></Td>
            <Td className="text-muted whitespace-nowrap">{formatDate(booking.createdAt.slice(0, 10))}</Td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <td colSpan={COLUMNS} className="p-0"><Pagination meta={meta} noun="bookings" /></td>
        </tr>
      </tfoot>
    </TableCard>
  );
}
