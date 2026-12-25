import type { Metadata } from "next";
import { Suspense } from "react";
import { FilterBar, FilterSelect, FilterText } from "@/components/admin/list/Filters";
import { ListError, TableSkeleton } from "@/components/admin/list/ListState";
import { ROOM_STATUS_LABELS } from "@/components/admin/RoomStatusBadge";
import { RoomsTable } from "@/components/admin/RoomsTable";
import { PageHeader } from "@/components/layout/PageHeader";
import type { UrlParams } from "@/lib/listQuery";
import { hotelOptions, listRooms } from "@/services/admin-service";

export const metadata: Metadata = { title: "Rooms" };

const STATUS_OPTIONS = Object.entries(ROOM_STATUS_LABELS).map(([value, label]) => ({ value, label }));

export default function RoomsPage({ searchParams }: PageProps<"/admin/rooms">) {
  return (
    <Suspense fallback={<><PageHeader title="Room Management" description="Manage room numbers, types, capacities, facilities, and statuses." /><TableSkeleton /></>}>
      <Rooms searchParams={searchParams} />
    </Suspense>
  );
}

async function Rooms({ searchParams }: { searchParams: Promise<UrlParams> }) {
  const params = await searchParams;
  const [result, hotels] = await Promise.all([listRooms(params), hotelOptions()]);
  if (!result.ok) {
    return (
      <>
        <PageHeader title="Room Management" description="Manage room numbers, types, capacities, facilities, and statuses." />
        <ListError title="Rooms couldn't be loaded" failure={result} />
      </>
    );
  }
  return (
    <RoomsTable
      rows={result.data.rows}
      meta={result.data.meta}
      hotels={hotels}
      filters={
        <FilterBar filterKeys={["q", "hotelId", "status"]}>
          <FilterText name="q" label="Search" placeholder="Room number or type" />
          <FilterSelect name="hotelId" label="Hotel" options={hotels} placeholder="All hotels" />
          <FilterSelect name="status" label="Room Status" options={STATUS_OPTIONS} placeholder="All statuses" />
        </FilterBar>
      }
    />
  );
}
