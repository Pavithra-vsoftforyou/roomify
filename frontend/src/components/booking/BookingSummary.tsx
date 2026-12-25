import { Star } from "lucide-react";
import { CoverImage } from "@/components/hotel/CoverImage";
import { formatMoney, formatNights } from "@/lib/format";
import { formatParty, type SearchContext } from "@/lib/search";
import type { HotelDetail, RoomSlot, RoomTypeOffer } from "@/types/api";

interface BookingSummaryProps {
  hotel: HotelDetail;
  offer: RoomTypeOffer;
  search: SearchContext;
  selectedRooms: RoomSlot[];
}

const ROW_CLASSES = "flex justify-between gap-3";

/** Price breakdown beside the guest form, one line per nightly rate, then tax and total. */
export function BookingSummary({ hotel, offer, search, selectedRooms }: BookingSummaryProps) {
  const quote = offer.quote;
  const stay = search.stay;
  if (!quote || !stay) return null;

  // Group nights by rate: "$185 × 2 nights", "$235 × 1 night".
  const byRate = new Map<number, number>();
  for (const night of quote.nights) byRate.set(night.rate, (byRate.get(night.rate) ?? 0) + 1);
  const lines = Array.from(byRate, ([rate, count]) => ({
    label: `${formatMoney(rate, hotel.currency)} × ${formatNights(count)}${search.rooms > 1 ? ` × ${search.rooms} rooms` : ""}`,
    amount: rate * count * search.rooms,
  }));

  return (
    <aside className="self-start rounded-xl border border-line bg-surface p-5 lg:sticky lg:top-20">
      <div className="flex gap-4">
        <CoverImage image={hotel.coverImage} slug={hotel.slug} hotelName={hotel.name} sizes="80px" className="size-20 shrink-0 rounded-lg" />
        <div>
          <h2 className="font-semibold">{hotel.name}</h2>
          <p className="text-sm text-muted">{offer.name}</p>
          <p className="text-sm font-medium">
            {selectedRooms.length === 1 ? "Room" : "Rooms"} <span className="font-mono">{selectedRooms.map((room) => room.roomNumber).join(", ")}</span>
          </p>
          <p className="mt-1 inline-flex items-center gap-1 text-sm text-gold-ink">
            <Star aria-hidden className="size-3.5 fill-gold text-gold" />
            {hotel.rating.toFixed(1)}
          </p>
        </div>
      </div>
      <dl className="mt-5 space-y-2.5 border-t border-line pt-5 text-sm">
        <div className={ROW_CLASSES}><dt className="text-muted">Check-in</dt><dd>{stay.checkIn}</dd></div>
        <div className={ROW_CLASSES}><dt className="text-muted">Check-out</dt><dd>{stay.checkOut}</dd></div>
        <div className={ROW_CLASSES}><dt className="text-muted">Duration</dt><dd>{formatNights(quote.nightCount)}</dd></div>
        <div className={ROW_CLASSES}><dt className="text-muted">Guests</dt><dd className="text-right">{formatParty(search, { withRooms: true })}</dd></div>
      </dl>
      <dl className="mt-5 space-y-2.5 border-t border-line pt-5 text-sm">
        {lines.map(({ label, amount }) => (
          <div key={label} className={ROW_CLASSES}>
            <dt className="text-muted">{label}</dt>
            <dd className="tabular-nums">{formatMoney(amount, hotel.currency)}</dd>
          </div>
        ))}
        <div className={ROW_CLASSES}><dt className="text-muted">Taxes &amp; Fees (12%)</dt><dd className="tabular-nums">{formatMoney(quote.taxAmount * search.rooms, hotel.currency)}</dd></div>
        <div className={`${ROW_CLASSES} border-t border-line pt-3 text-base font-bold`}>
          <dt>Total Payable</dt>
          <dd className="tabular-nums">{formatMoney(quote.totalAmount * search.rooms, hotel.currency)}</dd>
        </div>
      </dl>
      <p className="mt-3 text-[0.65rem] text-muted">Payment is settled at the hotel. Your reservation is confirmed instantly.</p>
    </aside>
  );
}
