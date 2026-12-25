import { CheckCircle2, MapPin } from "lucide-react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ratingLabel, themeForSlug } from "@/components/hotel/gradients";
import { HotelGallery } from "@/components/hotel/HotelGallery";
import { RoomTypeCard } from "@/components/hotel/RoomTypeCard";
import { ApiErrorNotice } from "@/components/ui/ApiErrorNotice";
import { BackButton } from "@/components/ui/BackButton";
import { Skeleton } from "@/components/ui/Skeleton";
import { apiGet } from "@/lib/api";
import { defaultStayDates } from "@/lib/dates";
import { formatMoney, formatNights } from "@/lib/format";
import { formatParty, searchContextFrom, searchQuery, type SearchContext } from "@/lib/search";
import type { HotelDetail } from "@/types/api";

export default function HotelDetailPage({ params, searchParams }: PageProps<"/properties/[id]">) {
  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <HotelDetailView params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

/** Prices are always quoted for a stay: the searched one, or tomorrow for two nights when the visitor just browsed. */
async function HotelDetailView({ params, searchParams }: PageProps<"/properties/[id]">) {
  await connection();
  const [{ id: slug }, query] = await Promise.all([params, searchParams]);
  const requested = searchContextFrom(query);
  const search: SearchContext = requested.stay ? requested : { ...requested, stay: { ...defaultStayDates(), nights: 2 } };

  const result = await apiGet<HotelDetail>(`/hotels/${encodeURIComponent(slug)}?${searchQuery(search)}`);
  if (!result.ok && result.code === "NOT_FOUND") notFound();
  if (!result.ok) {
    return (
      <div className="rounded-xl border border-line bg-surface">
        <ApiErrorNotice title="This hotel couldn't be loaded" code={result.code} />
      </div>
    );
  }

  const hotel = result.data;
  const theme = themeForSlug(hotel.slug);
  const stay = search.stay!;
  const resultsHref = `/properties?${searchQuery(requested)}`;
  // Cheapest nightly rate among room types with any room free. A big party can still book several rooms.
  const fromPrice = hotel.roomTypes
    .filter((offer) => offer.availableRooms > 0)
    .reduce<number | null>((lowest, offer) => {
      const rate = offer.quote?.averageRate ?? offer.basePrice;
      return lowest === null || rate < lowest ? rate : lowest;
    }, null);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {hotel.tagline && <span className="rounded-md bg-gold-soft px-2 py-1 font-medium text-gold-ink">{hotel.tagline}</span>}
          <span className="text-muted">{hotel.starRating}-Star Hotel</span>
        </div>
        <BackButton label="Back to Results" fallbackHref={resultsHref} />
      </div>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{hotel.name}</h1>
          <p className="mt-1 inline-flex items-center gap-1 text-sm text-muted">
            <MapPin aria-hidden className="size-3.5 text-gold-ink" />
            {hotel.address}, {[hotel.city, hotel.state].filter(Boolean).join(", ")}
          </p>
        </div>
        <div className="flex items-center gap-3 text-right">
          <p className="text-xs">
            <span className="block text-muted">Guest Rating ({hotel.reviewCount} reviews)</span>
            <span className="font-semibold">{ratingLabel(hotel.rating)}</span>
          </p>
          <span className="rounded-lg bg-navy px-2.5 py-2 text-sm font-bold text-gold">{hotel.rating.toFixed(1)}</span>
        </div>
      </div>

      {/* Photos uploaded in the admin console; gradient tiles stand in until there are any. */}
      <HotelGallery images={hotel.images} slug={hotel.slug} hotelName={hotel.name} />

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_17rem]">
        <div className="space-y-5">
          <section className="rounded-xl border border-line bg-surface p-6">
            <h2 className="font-semibold">About this property</h2>
            <p className="mt-3 text-sm text-muted">{hotel.description}</p>
          </section>
          <section className="rounded-xl border border-line bg-surface p-6">
            <h2 className="font-semibold">Popular Amenities</h2>
            <ul className="mt-4 grid gap-3 text-xs sm:grid-cols-2 md:grid-cols-3">
              {hotel.amenities.map((amenity) => (
                <li key={amenity} className="inline-flex items-center gap-2">
                  <CheckCircle2 aria-hidden className="size-3.5 text-gold-ink" />
                  {amenity}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="self-start rounded-xl bg-navy-deep p-5 text-white lg:sticky lg:top-20">
          <p className="text-[0.6rem] font-bold tracking-[0.18em] text-gold uppercase">Starting from</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">
            {fromPrice === null ? "Sold out" : formatMoney(fromPrice, hotel.currency)}
            {fromPrice !== null && <span className="ml-1 text-xs font-normal text-white/70">/ night</span>}
          </p>
          <dl className="mt-4 space-y-2 border-t border-white/15 pt-4 text-xs">
            <div className="flex justify-between"><dt className="text-white/70">Check-in</dt><dd>{stay.checkIn}</dd></div>
            <div className="flex justify-between"><dt className="text-white/70">Check-out</dt><dd>{stay.checkOut}</dd></div>
            <div className="flex justify-between"><dt className="text-white/70">Duration</dt><dd>{formatNights(stay.nights)}</dd></div>
            <div className="flex justify-between"><dt className="text-white/70">Guests</dt><dd>{formatParty(search, { withRooms: true })}</dd></div>
          </dl>
          {!requested.stay && <p className="mt-3 text-[0.65rem] text-white/60">Showing prices for tomorrow. Search from the home page to pick your dates.</p>}
          <a href="#rooms" className="mt-5 block rounded-lg bg-gold py-2.5 text-center text-sm font-semibold text-navy-deep hover:bg-gold/90">
            Reserve Now
          </a>
        </aside>
      </div>

      <section aria-labelledby="rooms" className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="rooms" className="scroll-mt-24 text-xl font-bold tracking-tight">Select Your Room</h2>
            <p className="mt-1 text-sm text-muted">
              Prices for {stay.checkIn} to {stay.checkOut}, {formatParty(search, { withRooms: true })}. Taxes shown at checkout.
            </p>
          </div>
          <p className="text-xs text-muted">{hotel.availableRooms} rooms available across {hotel.roomTypes.length} room types</p>
        </div>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          {hotel.roomTypes.map((offer) => (
            <RoomTypeCard key={offer.id} offer={offer} hotelSlug={hotel.slug} currency={hotel.currency} theme={theme} search={search} />
          ))}
        </div>
      </section>
    </>
  );
}
