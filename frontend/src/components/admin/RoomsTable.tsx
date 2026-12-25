"use client";

import { BedDouble, Plus } from "lucide-react";
import { useState, type ReactNode } from "react";
import { AddRoomsModal } from "@/components/admin/AddRoomsModal";
import { EmptyRows } from "@/components/admin/list/ListState";
import { Pagination } from "@/components/admin/list/Pagination";
import { PlainTh, SortableTh } from "@/components/admin/list/SortableTh";
import { RoomStatusBadge } from "@/components/admin/RoomStatusBadge";
import { PageHeader } from "@/components/layout/PageHeader";
import { TableCard, Td } from "@/components/ui/Table";
import { formatMoney, formatNumber } from "@/lib/format";
import type { AdminRoom, PageMeta } from "@/types/admin";

const COLUMNS = 6;

interface RoomsTableProps {
  rows: AdminRoom[];
  meta: PageMeta;
  hotels: { value: string; label: string }[];
  filters: ReactNode;
}

export function RoomsTable({ rows, meta, hotels, filters }: RoomsTableProps) {
  const [adding, setAdding] = useState(false);

  return (
    <>
      <PageHeader
        title="Room Management"
        description="Manage room numbers, types, capacities, facilities, and statuses."
        action={
          <button type="button" onClick={() => setAdding(true)} className="inline-flex items-center gap-2 rounded-lg bg-navy px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-soft">
            <Plus aria-hidden className="size-4" />
            Add New Room
          </button>
        }
      />

      {filters}

      <TableCard caption="Rooms">
        <thead>
          <tr>
            <SortableTh field="roomNumber" activeSort={meta.sort} activeDir={meta.dir}>Room #</SortableTh>
            <SortableTh field="roomType" activeSort={meta.sort} activeDir={meta.dir}>Room type</SortableTh>
            <SortableTh field="capacity" activeSort={meta.sort} activeDir={meta.dir}>Capacity</SortableTh>
            <PlainTh>Facilities</PlainTh>
            <SortableTh field="rate" activeSort={meta.sort} activeDir={meta.dir}>Rate / night</SortableTh>
            <SortableTh field="status" activeSort={meta.sort} activeDir={meta.dir}>Status</SortableTh>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.length === 0 && (
            <EmptyRows icon={BedDouble} title="No rooms match" colSpan={COLUMNS}>Change the filters or add a room.</EmptyRows>
          )}
          {rows.map((room) => (
            <tr key={room.id}>
              <Td className="font-mono font-semibold">
                {room.roomNumber}
                {room.floor !== null && <span className="block font-sans text-xs font-normal text-muted">Floor {room.floor}</span>}
              </Td>
              <Td className="whitespace-nowrap">
                <span className="font-medium">{room.roomType.name}</span> <span className="text-xs text-muted">· {room.roomType.code}</span>
                <span className="block text-xs text-muted">{room.hotel.name}</span>
              </Td>
              <Td className="whitespace-nowrap text-muted">
                {room.roomType.maxGuests} {room.roomType.maxGuests === 1 ? "Guest" : "Guests"}
                {room.roomType.sizeSqFt !== null && ` • ${formatNumber(room.roomType.sizeSqFt)} sq ft`}
              </Td>
              <Td>
                {room.facilities.length === 0 ? (
                  <span className="text-xs text-muted">None listed</span>
                ) : (
                  <ul className="flex max-w-xs flex-wrap gap-1">
                    {room.facilities.map((facility) => (
                      <li key={facility} className="rounded-full border border-line bg-canvas px-2 py-0.5 text-xs whitespace-nowrap">{facility}</li>
                    ))}
                  </ul>
                )}
              </Td>
              <Td className="font-semibold tabular-nums">{formatMoney(room.roomType.basePrice, room.hotel.currency)}</Td>
              <Td><RoomStatusBadge room={room} /></Td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={COLUMNS} className="p-0"><Pagination meta={meta} noun="rooms" /></td>
          </tr>
        </tfoot>
      </TableCard>

      <AddRoomsModal open={adding} onClose={() => setAdding(false)} hotels={hotels} />
    </>
  );
}
