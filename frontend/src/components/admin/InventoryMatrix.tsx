"use client";

import { CalendarX2 } from "lucide-react";
import { EmptyRows } from "@/components/admin/list/ListState";
import { Pagination } from "@/components/admin/list/Pagination";
import { PlainTh, SortableTh } from "@/components/admin/list/SortableTh";
import { TableCard, Td } from "@/components/ui/Table";
import type { InventoryResult } from "@/types/admin";

/** Colour by how tight the night is: none left, a few, or plenty. */
function cellClasses(available: number, total: number): string {
  if (total === 0) return "bg-canvas text-muted";
  if (available === 0) return "bg-negative-soft text-negative";
  if (available / total <= 0.34) return "bg-warning-soft text-warning";
  return "bg-positive-soft text-positive";
}

const dayFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const weekdayFormat = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" });

/** Rooms free per room type per night, straight from the rooms and bookings tables. */
export function InventoryMatrix({ result }: { result: InventoryResult }) {
  const { days, rows, meta } = result;
  const columns = days.length + 1;
  return (
    <TableCard caption="Rooms available per night">
      <thead>
        <tr>
          <SortableTh field="hotel" activeSort={meta.sort} activeDir={meta.dir}>Room type</SortableTh>
          {days.map((day) => {
            const date = new Date(`${day}T00:00:00Z`);
            return (
              <PlainTh key={day}>{`${weekdayFormat.format(date)} ${dayFormat.format(date)}`}</PlainTh>
            );
          })}
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {rows.length === 0 && (
          <EmptyRows icon={CalendarX2} title="No room types" colSpan={columns}>Add a hotel with room types to see availability here.</EmptyRows>
        )}
        {rows.map((row) => (
          <tr key={row.roomTypeId}>
            <Td className="whitespace-nowrap">
              <span className="font-semibold">{row.roomTypeName}</span>
              <span className="block text-xs text-muted">{row.hotelName}</span>
            </Td>
            {row.cells.map((cell) => (
              <Td key={cell.date}>
                <span
                  title={`${cell.available} of ${cell.total} free • ${cell.booked} booked${cell.blocked ? ` • ${cell.blocked} out of service` : ""}`}
                  className={`inline-block min-w-14 rounded-md px-2 py-1 text-center text-xs font-bold tabular-nums ${cellClasses(cell.available, cell.total)}`}
                >
                  {cell.available}<span className="font-normal opacity-70"> / {cell.total}</span>
                </span>
              </Td>
            ))}
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <td colSpan={columns} className="p-0"><Pagination meta={meta} noun="room types" /></td>
        </tr>
      </tfoot>
    </TableCard>
  );
}
