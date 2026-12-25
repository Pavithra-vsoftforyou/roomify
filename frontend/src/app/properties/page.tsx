import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { PropertyList } from "@/components/hotel/PropertyList";
import { ApiErrorNotice } from "@/components/ui/ApiErrorNotice";
import { Skeleton } from "@/components/ui/Skeleton";
import { apiGet } from "@/lib/api";
import { searchContextFrom, searchQuery } from "@/lib/search";
import type { HotelSummary } from "@/types/api";

export const metadata: Metadata = { title: "Hotels" };

export default function HotelsPage({ searchParams }: PageProps<"/properties">) {
  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Suspense fallback={<HotelsSkeleton />}>
        <Hotels searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

/** With a search in the URL, prices and availability are for those dates. Without one, every hotel is listed as-is. */
async function Hotels({ searchParams }: Pick<PageProps<"/properties">, "searchParams">) {
  await connection();
  const search = searchContextFrom(await searchParams);
  const result = await apiGet<HotelSummary[]>(`/hotels?${searchQuery(search)}`);
  if (!result.ok) {
    return (
      <div className="rounded-xl border border-line bg-surface">
        <ApiErrorNotice title="Hotels couldn't be loaded" code={result.code} />
      </div>
    );
  }
  return <PropertyList listings={result.data} search={search} />;
}

function HotelsSkeleton() {
  return (
    <div role="status" aria-label="Loading hotels" className="space-y-6">
      <Skeleton className="h-12 w-full max-w-md" />
      <Skeleton className="h-56 w-full" />
      <Skeleton className="h-56 w-full" />
    </div>
  );
}
