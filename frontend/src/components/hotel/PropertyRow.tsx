import { BedDouble, ChevronRight, MapPin, Star } from "lucide-react";
import Link from "next/link";
import { CoverImage } from "@/components/hotel/CoverImage";
import { formatMoney } from "@/lib/format";
import { searchQuery, type SearchContext } from "@/lib/search";
import type { HotelSummary } from "@/types/api";

interface PropertyRowProps {
  hotel: HotelSummary;
  search: SearchContext;
}

/** Full-width hotel card on the Hotels page. */
export function PropertyRow({ hotel, search }: PropertyRowProps) {
  const soldOut = search.stay !== null && hotel.fromPrice === null;
  const href = `/properties/${hotel.slug}?${searchQuery({ ...search, q: "" })}`;

  return (
    <article className="grid overflow-hidden rounded-xl border border-line bg-surface md:grid-cols-[14rem_1fr]">
      <CoverImage image={hotel.coverImage} slug={hotel.slug} hotelName={hotel.name} sizes="(min-width: 768px) 14rem, 100vw" className="aspect-[4/3] md:aspect-auto">
        <span className="absolute top-3 left-3 rounded-md bg-navy-deep/80 px-2 py-1 text-[0.65rem] font-medium text-white">
          {hotel.starRating}-Star
        </span>
      </CoverImage>

      <div className="flex flex-col p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold">{hotel.name}</h3>
            <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted">
              <MapPin aria-hidden className="size-3 text-gold-ink" />
              {[hotel.city, hotel.state].filter(Boolean).join(", ")}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-md bg-navy px-2 py-1 text-xs font-semibold text-white">
            <Star aria-hidden className="size-3 fill-gold text-gold" />
            {hotel.rating.toFixed(1)}
          </span>
        </div>
        {hotel.description && <p className="mt-3 text-sm text-muted">{hotel.description}</p>}
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {hotel.amenities.map((amenity) => (
            <li key={amenity} className="rounded-md bg-canvas px-2.5 py-1 text-[0.7rem] text-muted">{amenity}</li>
          ))}
        </ul>
        <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-t border-line pt-4">
          <p>
            <span className={`inline-flex items-center gap-1 text-xs font-semibold ${soldOut ? "text-negative" : "text-positive"}`}>
              <BedDouble aria-hidden className="size-3.5" />
              {search.stay ? `${hotel.availableRooms} of ${hotel.totalRooms} rooms available` : `${hotel.totalRooms} rooms`}
            </span>
            <span className="block">
              {hotel.fromPrice === null ? (
                <span className="text-sm font-semibold text-muted">No rooms for these dates</span>
              ) : (
                <>
                  <span className="text-xl font-bold tabular-nums">{formatMoney(hotel.fromPrice, hotel.currency)}</span>
                  <span className="ml-1 text-[0.65rem] text-muted">/ night</span>
                </>
              )}
            </span>
          </p>
          <Link href={href} className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-soft">
            {soldOut ? "View Hotel" : "Select Room"}
            <ChevronRight aria-hidden className="size-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
