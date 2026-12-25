import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingsTable } from "@/components/admin/BookingsTable";
import { FilterBar, FilterSelect, FilterText } from "@/components/admin/list/Filters";
import { ListError, TableSkeleton } from "@/components/admin/list/ListState";
import { PageHeader } from "@/components/layout/PageHeader";
import type { UrlParams } from "@/lib/listQuery";
import { hotelOptions, listBookings } from "@/services/admin-service";

export const metadata: Metadata = { title: "Bookings" };

const STATUS_OPTIONS = [
  { value: "PENDING", label: "Pending" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "CHECKED_IN", label: "Checked in" },
  { value: "CHECKED_OUT", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "NO_SHOW", label: "No-show" },
];

export default function BookingsPage({ searchParams }: PageProps<"/admin/bookings">) {
  return (
    <>
      <PageHeader title="Booking Management" description="Every reservation, with its guest, rooms, dates and status." />
      <Suspense fallback={<TableSkeleton />}>
        <Bookings searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Bookings({ searchParams }: { searchParams: Promise<UrlParams> }) {
  const params = await searchParams;
  const [result, hotels] = await Promise.all([listBookings(params), hotelOptions()]);
  const filters = (
    <FilterBar filterKeys={["q", "status", "hotelId"]}>
      <FilterText name="q" label="Search" placeholder="Booking ID, guest or email" className="lg:min-w-56" />
      <FilterSelect name="status" label="Status" options={STATUS_OPTIONS} placeholder="All statuses" />
      <FilterSelect name="hotelId" label="Hotel" options={hotels} placeholder="All hotels" />
    </FilterBar>
  );
  if (!result.ok) {
    return (
      <>
        {filters}
        <ListError title="Bookings couldn't be loaded" failure={result} />
      </>
    );
  }
  return (
    <>
      {filters}
      <BookingsTable rows={result.data.rows} meta={result.data.meta} />
    </>
  );
}
