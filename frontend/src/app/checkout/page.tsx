import { CheckCircle2 } from "lucide-react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { BookingSummary } from "@/components/booking/BookingSummary";
import { CheckoutForm } from "@/components/booking/CheckoutForm";
import { ApiErrorNotice } from "@/components/ui/ApiErrorNotice";
import { BackButton } from "@/components/ui/BackButton";
import { Skeleton } from "@/components/ui/Skeleton";
import { apiGet } from "@/lib/api";
import { stayDatesFrom, toDateInput } from "@/lib/dates";
import { searchContextFrom, searchQuery, type SearchContext } from "@/lib/search";
import { getSession } from "@/lib/session";
import type { HotelDetail } from "@/types/api";

export const metadata: Metadata = { title: "Guest Details" };

export default function CheckoutPage({ searchParams }: PageProps<"/checkout">) {
  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Checkout searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Checkout({ searchParams }: Pick<PageProps<"/checkout">, "searchParams">) {
  await connection();
  const [query, session] = await Promise.all([searchParams, getSession()]);
  const slug = typeof query.hotel === "string" ? query.hotel : "";
  const roomTypeId = typeof query.roomTypeId === "string" ? query.roomTypeId : "";
  if (!slug || !roomTypeId) notFound();

  const { checkIn, checkOut } = stayDatesFrom(query);
  const requested = searchContextFrom(query);
  const search: SearchContext = { ...requested, stay: { checkIn, checkOut, nights: 0 } };

  const result = await apiGet<HotelDetail>(`/hotels/${encodeURIComponent(slug)}?${searchQuery(search)}`);
  if (!result.ok && result.code === "NOT_FOUND") notFound();
  if (!result.ok) {
    return (
      <div className="rounded-xl border border-line bg-surface">
        <ApiErrorNotice title="The room couldn't be loaded" code={result.code} />
      </div>
    );
  }
  const hotel = result.data;
  const offer = hotel.roomTypes.find((roomType) => roomType.id === roomTypeId);
  if (!offer || !offer.quote) notFound();
  search.stay = { checkIn, checkOut, nights: offer.quote.nightCount };

  // Rooms are picked by number on the hotel page. Without a full pick, go back there.
  const roomIds = typeof query.roomIds === "string" ? query.roomIds.split(",").filter(Boolean) : [];
  const selectedRooms = roomIds.map((id) => offer.rooms.find((room) => room.id === id)).filter((room) => room !== undefined);
  if (selectedRooms.length !== search.rooms || selectedRooms.length !== roomIds.length) {
    redirect(`/properties/${hotel.slug}?${searchQuery(search)}#rooms`);
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <ol className="flex flex-wrap items-center gap-3 text-sm">
          <li className="inline-flex items-center gap-2 font-medium text-positive">
            <CheckCircle2 aria-hidden className="size-4" />
            Select Room
          </li>
          <li aria-hidden className="h-px w-10 bg-line" />
          <li className="inline-flex items-center gap-2 font-semibold" aria-current="step">
            <span className="grid size-6 place-items-center rounded-full bg-navy text-xs text-gold">2</span>
            Guest Details
          </li>
          <li aria-hidden className="h-px w-10 bg-line" />
          <li className="text-muted">3. Confirmation</li>
        </ol>
        <BackButton label="Back" fallbackHref={`/properties/${hotel.slug}?${searchQuery(search)}`} />
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_22rem]">
        <CheckoutForm
          hotel={hotel}
          offer={offer}
          search={search}
          checkIn={checkIn}
          checkOut={checkOut}
          today={toDateInput(new Date())}
          isSignedIn={session !== null}
          defaultName={session?.name ?? ""}
          defaultEmail={session?.email ?? ""}
          selectedRooms={selectedRooms}
        />
        <BookingSummary hotel={hotel} offer={offer} search={search} selectedRooms={selectedRooms} />
      </div>
    </>
  );
}
