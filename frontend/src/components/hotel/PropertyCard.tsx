import { ChevronRight, MapPin, Star } from "lucide-react";
import Link from "next/link";
import { CoverImage } from "@/components/hotel/CoverImage";
import { formatMoney } from "@/lib/format";
import type { HotelSummary } from "@/types/api";

/** Signature hotel card on the home page. */
export function PropertyCard({ hotel }: { hotel: HotelSummary }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface">
      <CoverImage image={hotel.coverImage} slug={hotel.slug} hotelName={hotel.name} sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" className="aspect-[4/3]">
        {hotel.tagline && (
          <span className="absolute top-3 left-3 rounded-md bg-navy-deep/80 px-2 py-1 text-[0.65rem] font-medium text-white">{hotel.tagline}</span>
        )}
        <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-md bg-navy-deep/80 px-2 py-1 text-[0.65rem] font-semibold text-white">
          <Star aria-hidden className="size-3 fill-gold text-gold" />
          {hotel.rating.toFixed(1)}
        </span>
      </CoverImage>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-sm font-semibold">{hotel.name}</h3>
        <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted">
          <MapPin aria-hidden className="size-3" />
          {[hotel.city, hotel.state].filter(Boolean).join(", ")}
        </p>
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3">
          <p className="text-sm font-bold tabular-nums">
            {hotel.fromPrice === null ? "Sold out" : formatMoney(hotel.fromPrice, hotel.currency)}
            {hotel.fromPrice !== null && <span className="ml-1 text-[0.65rem] font-normal text-muted">/ night</span>}
          </p>
          <Link href={`/properties/${hotel.slug}`} className="inline-flex items-center gap-0.5 text-xs font-semibold text-gold-ink hover:underline">
            Explore
            <ChevronRight aria-hidden className="size-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
