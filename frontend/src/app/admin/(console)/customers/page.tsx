import type { Metadata } from "next";
import { Suspense } from "react";
import { CustomersTable } from "@/components/admin/CustomersTable";
import { FilterBar, FilterText } from "@/components/admin/list/Filters";
import { ListError, TableSkeleton } from "@/components/admin/list/ListState";
import { PageHeader } from "@/components/layout/PageHeader";
import type { UrlParams } from "@/lib/listQuery";
import { listCustomers } from "@/services/admin-service";

export const metadata: Metadata = { title: "Customers" };

export default function CustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  return (
    <>
      <PageHeader title="Customer Management" description="Registered guests and their lifetime booking value." />
      <Suspense fallback={<TableSkeleton />}>
        <Customers searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Customers({ searchParams }: { searchParams: Promise<UrlParams> }) {
  const params = await searchParams;
  const result = await listCustomers(params);
  const filters = (
    <FilterBar filterKeys={["q"]}>
      <FilterText name="q" label="Search" placeholder="Name or email address" className="lg:max-w-md" />
    </FilterBar>
  );
  if (!result.ok) {
    return (
      <>
        {filters}
        <ListError title="Customers couldn't be loaded" failure={result} />
      </>
    );
  }
  return (
    <>
      {filters}
      <CustomersTable rows={result.data.rows} meta={result.data.meta} />
    </>
  );
}
