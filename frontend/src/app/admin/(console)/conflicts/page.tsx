import type { Metadata } from "next";
import { Suspense } from "react";
import { ConflictsTable } from "@/components/admin/ConflictsTable";
import { FilterBar, FilterSelect, FilterText } from "@/components/admin/list/Filters";
import { ListError, TableSkeleton } from "@/components/admin/list/ListState";
import { PageHeader } from "@/components/layout/PageHeader";
import { cleanParams, type UrlParams } from "@/lib/listQuery";
import { hotelOptions, listConflicts } from "@/services/admin-service";

export const metadata: Metadata = { title: "Double-Booking Log" };

const FILTER_KEYS = ["hotelId", "room", "status", "stage"];

export default function ConflictsPage({ searchParams }: PageProps<"/admin/conflicts">) {
  return (
    <>
      <PageHeader title="Double-Booking Log" description="Attempts to book a room that was already taken, and the booking that stood in the way." />
      <Suspense fallback={<TableSkeleton />}>
        <Conflicts searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Conflicts({ searchParams }: { searchParams: Promise<UrlParams> }) {
  const params = await searchParams;
  const [result, hotels] = await Promise.all([listConflicts(params), hotelOptions()]);
  const clean = cleanParams(params);
  const hasFilters = FILTER_KEYS.some((key) => clean[key]);
  const filters = (
    <FilterBar filterKeys={FILTER_KEYS}>
      <FilterText name="room" label="Search room" placeholder="Room number, e.g. 301" />
      <FilterSelect name="hotelId" label="Hotel" options={hotels} placeholder="All hotels" />
      <FilterSelect name="status" label="Conflict Status" options={[{ value: "PREVENTED", label: "Refused" }, { value: "RESOLVED", label: "Resolved" }]} placeholder="All" />
      <FilterSelect name="stage" label="Detected During" options={[{ value: "VALIDATION", label: "Availability validation" }, { value: "CONFIRMATION", label: "Booking confirmation" }]} placeholder="Either stage" />
    </FilterBar>
  );
  if (!result.ok) {
    return (
      <>
        {filters}
        <ListError title="The log couldn't be loaded" failure={result} />
      </>
    );
  }
  return (
    <>
      {filters}
      <ConflictsTable rows={result.data.rows} meta={result.data.meta} hasFilters={hasFilters} />
    </>
  );
}
