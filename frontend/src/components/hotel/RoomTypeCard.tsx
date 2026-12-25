import { BedDouble, Check, ImageIcon, Maximize2, Users } from "lucide-react";
import { HOTEL_GRADIENTS } from "@/components/hotel/gradients";
import { RoomPicker } from "@/components/hotel/RoomPicker";
import { formatMoney, formatNights } from "@/lib/format";
import { searchQuery, type SearchContext } from "@/lib/search";
import type { HotelTheme } from "@/types";
import type { RoomTypeOffer } from "@/types/api";

interface RoomTypeCardProps {
  offer: RoomTypeOffer;
  hotelSlug: string;
  currency: string;
  theme: HotelTheme;
  search: SearchContext;
}

/**
 * One room type under "Select Your Room". Every type is shown with its room numbers; when the party
 * needs more rooms than were searched for, that many must be picked, and only a true sell-out hides the picker.
 */
export function RoomTypeCard({ offer, hotelSlug, currency, theme, search }: RoomTypeCardProps) {
  const guests = search.adults + search.children;
  const roomsNeeded = Math.max(search.rooms, Math.ceil(guests / offer.maxGuests));
  const soldOut = offer.availableRooms < roomsNeeded;
  const checkoutQuery = searchQuery({ ...search, rooms: roomsNeeded }, { hotel: hotelSlug, roomTypeId: offer.id });
  const nightly = offer.quote?.averageRate ?? offer.basePrice;
  const lowStock = !soldOut && offer.availableRooms <= 2;

  const facts = [
    { icon: Users, text: `Up to ${offer.maxGuests} guests` },
    offer.bedType && { icon: BedDouble, text: offer.bedType },
    offer.sizeSqFt && { icon: Maximize2, text: `${offer.sizeSqFt} sq ft` },
  ].filter((fact): fact is { icon: typeof Users; text: string } => Boolean(fact));

  return (
    <article aria-labelledby={`room-${offer.id}`} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-shadow hover:shadow-lg">
      {/* Room image. A themed tile stands in until photos are uploaded for the room type. */}
      <div role="img" aria-label={`${offer.name} photo`} className={`relative h-44 ${HOTEL_GRADIENTS[theme]} ${soldOut ? "opacity-60" : "opacity-90"}`}>
        <ImageIcon aria-hidden className="absolute right-4 bottom-4 size-5 text-white/50" />
        <span className="absolute top-3 left-3 rounded-md bg-navy-deep/85 px-2 py-1 font-mono text-[0.65rem] font-semibold tracking-wider text-gold">
          {offer.code}
        </span>
        <span
          className={`absolute top-3 right-3 rounded-md px-2 py-1 text-[0.65rem] font-semibold ${
            soldOut ? "bg-negative text-white" : lowStock ? "bg-warning text-white" : "bg-surface/95 text-positive"
          }`}
        >
          {soldOut ? "Sold out for these dates" : `${offer.availableRooms} of ${offer.totalRooms} rooms available`}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 id={`room-${offer.id}`} className="text-lg font-semibold">{offer.name}</h3>
            <p className="text-xs text-muted">Room type {offer.code}</p>
          </div>
          <p className="shrink-0 text-right">
            <span className="block text-xl leading-tight font-bold tabular-nums">{formatMoney(nightly, currency)}</span>
            <span className="text-[0.65rem] text-muted">per night</span>
          </p>
        </div>

        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
          {facts.map(({ icon: Icon, text }) => (
            <li key={text} className="inline-flex items-center gap-1.5">
              <Icon aria-hidden className="size-3.5 text-gold-ink" />
              {text}
            </li>
          ))}
        </ul>
        {offer.description && <p className="mt-3 text-sm text-muted">{offer.description}</p>}

        <p className="mt-4 text-[0.65rem] font-bold tracking-[0.15em] text-muted uppercase">Room facilities</p>
        <ul className="mt-1.5 flex flex-wrap gap-1.5">
          {offer.amenities.map((amenity) => (
            <li key={amenity} className="inline-flex items-center gap-1 rounded-md bg-canvas px-2 py-1 text-[0.7rem] text-muted">
              <Check aria-hidden className="size-3 text-positive" />
              {amenity}
            </li>
          ))}
        </ul>

        <div className="mt-5 border-t border-line pt-4 mt-auto">
          <p className="text-xs text-muted">
            {offer.quote ? (
              <>
                <span className="block text-base font-bold text-ink tabular-nums">{formatMoney(offer.quote.totalAmount * roomsNeeded, currency)}</span>
                for {formatNights(offer.quote.nightCount)}
                {roomsNeeded > 1 && `, ${roomsNeeded} rooms`}, taxes included
              </>
            ) : (
              `Weekend ${formatMoney(offer.weekendPrice ?? offer.basePrice, currency)} / night`
            )}
            {roomsNeeded > search.rooms && !soldOut && (
              <span className="mt-1 block text-warning">{guests} guests need {roomsNeeded} rooms of this type.</span>
            )}
          </p>
          {soldOut ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-negative">
                {offer.availableRooms === 0 ? "Every room of this type is booked for these dates." : `Only ${offer.availableRooms} of this type ${offer.availableRooms === 1 ? "is" : "are"} free, but ${roomsNeeded} are needed.`}
              </p>
              <button type="button" disabled className="rounded-lg bg-navy px-5 py-2.5 text-sm font-semibold text-white opacity-40 disabled:cursor-not-allowed">
                Unavailable
              </button>
            </div>
          ) : (
            <RoomPicker rooms={offer.rooms} roomsNeeded={roomsNeeded} checkoutQuery={checkoutQuery} roomTypeName={offer.name} />
          )}
        </div>
      </div>
    </article>
  );
}
