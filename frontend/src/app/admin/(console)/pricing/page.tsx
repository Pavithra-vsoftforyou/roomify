import type { Metadata } from "next";
import { Suspense } from "react";
import { FilterBar, FilterSelect } from "@/components/admin/list/Filters";
import { ListError, TableSkeleton } from "@/components/admin/list/ListState";
import { RateBandFilter } from "@/components/admin/list/RateBandFilter";
import { PricingTable } from "@/components/admin/PricingTable";
import { PageHeader } from "@/components/layout/PageHeader";
import type { UrlParams } from "@/lib/listQuery";
import { hotelOptions, listPricing } from "@/services/admin-service";

export const metadata: Metadata = { title: "Pricing" };

const TITLE = "Pricing Management";
const DESCRIPTION = "Normal, weekend and peak rates for every room type.";

export default function PricingPage({ searchParams }: PageProps<"/admin/pricing">) {
  return (
    <>
      <PageHeader title={TITLE} description={DESCRIPTION} />
      <Suspense fallback={<TableSkeleton />}>
        <Pricing searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Pricing({ searchParams }: { searchParams: Promise<UrlParams> }) {
  const params = await searchParams;
  const [result, hotels] = await Promise.all([listPricing(params), hotelOptions()]);
  const filters = (
    <FilterBar filterKeys={["minRate", "maxRate", "hotelId"]}>
      <FilterSelect name="hotelId" label="Hotel" options={hotels} placeholder="All hotels" />
      <RateBandFilter />
    </FilterBar>
  );
  if (!result.ok) {
    return (
      <>
        {filters}
        <ListError title="Pricing couldn't be loaded" failure={result} />
      </>
    );
  }
  return <PricingTable rows={result.data.rows} meta={result.data.meta} filters={filters} />;
}
