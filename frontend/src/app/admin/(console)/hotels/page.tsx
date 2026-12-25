import type { Metadata } from "next";
import { Suspense } from "react";
import { HotelsTable } from "@/components/admin/HotelsTable";
import { CityFilter } from "@/components/admin/list/CityFilter";
import { FilterBar, FilterSelect, FilterText } from "@/components/admin/list/Filters";
import { ListError, TableSkeleton } from "@/components/admin/list/ListState";
import { PageHeader } from "@/components/layout/PageHeader";
import type { UrlParams } from "@/lib/listQuery";
import { listHotels } from "@/services/admin-service";

export const metadata: Metadata = { title: "Hotels" };

export default function HotelsPage({ searchParams }: PageProps<"/admin/hotels">) {
  return (
    <Suspense fallback={<><PageHeader title="Hotel Management" description="Add, edit, or manage properties." /><TableSkeleton /></>}>
      <Hotels searchParams={searchParams} />
    </Suspense>
  );
}

async function Hotels({ searchParams }: { searchParams: Promise<UrlParams> }) {
  const params = await searchParams;
  const result = await listHotels(params);
  if (!result.ok) {
    return (
      <>
        <PageHeader title="Hotel Management" description="Add, edit, or manage properties." />
        <ListError title="Hotels couldn't be loaded" failure={result} />
      </>
    );
  }
  return (
    <>
      <HotelsTable
        rows={result.data.rows}
        meta={result.data.meta}
        filters={
          <FilterBar filterKeys={["q", "city", "status"]}>
            <FilterText name="q" label="Search" placeholder="Hotel or city" />
            <CityFilter />
            <FilterSelect name="status" label="Status" options={[{ value: "active", label: "Active" }, { value: "inactive", label: "Inactive" }]} />
          </FilterBar>
        }
      />
    </>
  );
}
