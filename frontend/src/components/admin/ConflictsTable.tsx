"use client";

import { ShieldCheck } from "lucide-react";
import { BookingStatusBadge } from "@/components/admin/BookingStatusBadge";
import { EmptyRows } from "@/components/admin/list/ListState";
import { Pagination } from "@/components/admin/list/Pagination";
import { PlainTh, SortableTh } from "@/components/admin/list/SortableTh";
import { Badge } from "@/components/ui/Badge";
import { TableCard, Td } from "@/components/ui/Table";
import { formatDate, formatMoney } from "@/lib/format";
import type { ConflictRow, PageMeta } from "@/types/admin";

const COLUMNS = 9;
const detectedFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });

/** Where the attempt was stopped: the pre-check on Guest Details, or the booking transaction. */
function StageBadge({ stage }: { stage: ConflictRow["stage"] }) {
  return stage === "VALIDATION" ? <Badge tone="info">Availability validation</Badge> : <Badge tone="warning">Booking confirmation</Badge>;
}

/** Every refused double-booking attempt, with the booking that was in the way. */
export function ConflictsTable({ rows, meta, hasFilters }: { rows: ConflictRow[]; meta: PageMeta; hasFilters: boolean }) {
  return (
    <TableCard caption="Double-booking log">
      <thead>
        <tr>
          <PlainTh className="min-w-52">Booking ID</PlainTh>
          <SortableTh field="hotel" activeSort={meta.sort} activeDir={meta.dir} className="min-w-48">Hotel</SortableTh>
          <PlainTh className="min-w-40">Room</PlainTh>
          <PlainTh>Customer</PlainTh>
          <SortableTh field="checkInDate" activeSort={meta.sort} activeDir={meta.dir}>Requested stay</SortableTh>
          <SortableTh field="quotedAmount" activeSort={meta.sort} activeDir={meta.dir}>Amount</SortableTh>
          <SortableTh field="status" activeSort={meta.sort} activeDir={meta.dir}>Booking status</SortableTh>
          <SortableTh field="stage" activeSort={meta.sort} activeDir={meta.dir}>Detected during</SortableTh>
          <SortableTh field="detectedAt" activeSort={meta.sort} activeDir={meta.dir}>Detected</SortableTh>
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {rows.length === 0 && (
          <EmptyRows icon={ShieldCheck} title={hasFilters ? "No conflicts match these filters" : "No double-booking attempts recorded"} colSpan={COLUMNS}>
            {hasFilters
              ? "Clear or change the filters to see other entries."
              : "Every attempt to book a room that is already taken is refused and logged here, with the booking that was in the way."}
          </EmptyRows>
        )}
        {rows.map((row) => (
          <tr key={row.id} className="align-top">
            <Td>
              {row.conflictingBooking ? (
                <>
                  <span className="font-mono font-semibold">{row.conflictingBooking.reference}</span>
                  <span className="block text-xs text-muted">Existing booking</span>
                </>
              ) : (
                <span className="text-xs text-muted">No single booking identified</span>
              )}
              {row.attemptKey && <span className="mt-1 block font-mono text-[0.65rem] text-muted" title="Idempotency key of the refused attempt">Attempt {row.attemptKey.slice(0, 12)}…</span>}
            </Td>
            <Td className="font-medium">{row.hotel.name}</Td>
            <Td>
              {row.roomNumber ? <span className="font-mono font-semibold">Room {row.roomNumber}</span> : <span className="text-muted">Any room</span>}
              <span className="block text-xs text-muted">{row.roomType.name}</span>
            </Td>
            <Td>
              <span className="font-medium">{row.customerName ?? <span className="text-muted">Not signed in</span>}</span>
              {row.customerEmail && <span className="block text-xs text-muted">{row.customerEmail}</span>}
            </Td>
            <Td className="whitespace-nowrap">
              {formatDate(row.checkInDate)} → {formatDate(row.checkOutDate)}
              <span className="block text-xs text-muted">{row.requestedRooms} {row.requestedRooms === 1 ? "room" : "rooms"} requested, {row.availableRooms} free</span>
            </Td>
            <Td className="font-semibold tabular-nums whitespace-nowrap">{row.quotedAmount === null ? <span className="font-normal text-muted">Not quoted</span> : formatMoney(row.quotedAmount, row.currency)}</Td>
            <Td>
              <Badge tone={row.status === "PREVENTED" ? "negative" : "positive"}>{row.status === "PREVENTED" ? "Refused" : "Resolved"}</Badge>
              {row.conflictingBooking && (
                <span className="mt-1.5 block">
                  <BookingStatusBadge status={row.conflictingBooking.status} />
                </span>
              )}
            </Td>
            <Td><StageBadge stage={row.stage} /></Td>
            <Td className="text-muted whitespace-nowrap">
              {detectedFormat.format(new Date(row.detectedAt))}
              {row.resolvedAt && <span className="block text-xs">Resolved {detectedFormat.format(new Date(row.resolvedAt))}</span>}
            </Td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <td colSpan={COLUMNS} className="p-0"><Pagination meta={meta} noun="conflicts" /></td>
        </tr>
      </tfoot>
    </TableCard>
  );
}
