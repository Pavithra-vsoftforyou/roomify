import type { Metadata } from "next";
import { Suspense } from "react";
import { InventoryMatrix } from "@/components/admin/InventoryMatrix";
import { FilterBar, FilterDateRange, FilterSelect } from "@/components/admin/list/Filters";
import { ListError, TableSkeleton } from "@/components/admin/list/ListState";
import { PageHeader } from "@/components/layout/PageHeader";
import { formatDateRange } from "@/lib/format";
import type { UrlParams } from "@/lib/listQuery";
import { getInventory, hotelOptions } from "@/services/admin-service";

export const metadata: Metadata = { title: "Inventory" };

const TITLE = "Inventory & Availability";

export default function InventoryPage({ searchParams }: PageProps<"/admin/inventory">) {
  return (
    <Suspense fallback={<><PageHeader title={TITLE} description="Rooms free per night, by room type." /><TableSkeleton /></>}>
      <Inventory searchParams={searchParams} />
    </Suspense>
  );
}

async function Inventory({ searchParams }: { searchParams: Promise<UrlParams> }) {
  const params = await searchParams;
  const [result, hotels] = await Promise.all([getInventory(params), hotelOptions()]);
  const filters = (
    <FilterBar filterKeys={["from", "to", "hotelId"]}>
      <FilterDateRange fromLabel="Start date" toLabel="End date" />
      <FilterSelect name="hotelId" label="Hotel" options={hotels} placeholder="All hotels" />
    </FilterBar>
  );
  if (!result.ok) {
    return (
      <>
        <PageHeader title={TITLE} description="Rooms free per night, by room type." />
        {filters}
        <ListError title="Inventory couldn't be loaded" failure={result} />
      </>
    );
  }
  const { days } = result.data;
  const first = days[0];
  const last = days[days.length - 1];
  return (
    <>
      <PageHeader title={TITLE} description={first && last ? `Rooms free per night from ${formatDateRange(first, last)}. Pick a range of up to 31 days.` : "Rooms free per night, by room type."} />
      {filters}
      <InventoryMatrix result={result.data} />
    </>
  );
}
