import { prisma } from "../config/database.js";
import type { Prisma } from "../generated/prisma/client.js";
import { ApiError } from "../utils/api-error.js";
import { env } from "../config/env.js";
import { addDays, todayIn } from "../utils/dates.js";
import { countActiveRooms, countFreeRooms, findFreeRoomsById, listRoomSlots, type RoomSlot, type Stay } from "./availability.service.js";
import { recordConflict } from "./conflicts.service.js";
import { hotelImagesInclude, type HotelImageRow } from "./hotel-images.service.js";
import { money, quoteStay, taxOn, toNumber, type NightRate } from "./pricing.service.js";

export interface GuestParty {
  adults: number;
  children: number;
  rooms: number;
}

export interface SearchOptions {
  q?: string;
  stay?: Stay;
  party: GuestParty;
}

export interface RoomTypeOffer {
  id: string;
  code: string;
  name: string;
  description: string | null;
  maxGuests: number;
  bedType: string | null;
  sizeSqFt: number | null;
  amenities: string[];
  basePrice: number;
  weekendPrice: number | null;
  totalRooms: number;
  /** For the searched stay, or in service today when no dates were given. */
  availableRooms: number;
  /** Whether the party fits in the requested number of rooms of this type. */
  fitsParty: boolean;
  /** Every physical room of this type, with its state for the stay (or tonight), so the guest can pick by number. */
  rooms: RoomSlot[];
  /** Only when dates were given. Per room. */
  quote: { nightCount: number; averageRate: number; subtotal: number; taxAmount: number; totalAmount: number; nights: NightRate[] } | null;
}

export interface HotelSummary {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  description: string | null;
  address: string;
  city: string;
  state: string | null;
  country: string;
  starRating: number;
  rating: number;
  reviewCount: number;
  amenities: string[];
  currency: string;
  /** Cheapest room type that fits the party, per night. Null when nothing fits or is free. */
  fromPrice: number | null;
  roomTypeNames: string[];
  totalRooms: number;
  availableRooms: number;
  /** The cover photo, or null until one is uploaded. */
  coverImage: HotelImageRow | null;
  updatedAt: string;
}

export interface HotelDetail extends HotelSummary {
  roomTypes: RoomTypeOffer[];
  /** Every photo in gallery order, the cover first. */
  images: HotelImageRow[];
}

export interface AvailabilityCheck {
  hotel: { slug: string; name: string };
  roomType: { id: string; name: string };
  checkIn: string;
  checkOut: string;
  requestedRooms: number;
  availableRooms: number;
  /** When specific rooms were asked about: the ones no longer free, by door number. */
  unavailableRoomNumbers: string[];
  /** True when every requested room is free for every night. */
  available: boolean;
}

export interface Suggestion {
  type: "hotel" | "city";
  label: string;
  detail: string;
  value: string;
}

const hotelWithRoomTypes = (stay: Stay | undefined) =>
  ({
    images: hotelImagesInclude,
    roomTypes: {
      where: { isActive: true },
      orderBy: { basePrice: "asc" },
      include: {
        dailyPricing: stay ? { where: { date: { gte: stay.checkIn, lt: stay.checkOut } } } : false,
      },
    },
  }) satisfies Prisma.HotelInclude;

type HotelRow = Prisma.HotelGetPayload<{ include: ReturnType<typeof hotelWithRoomTypes> }>;

async function offersFor(hotel: HotelRow, stay: Stay | undefined, party: GuestParty): Promise<RoomTypeOffer[]> {
  // Without dates, room states are for tonight.
  const tonight = todayIn(env.APP_TIMEZONE);
  const slotStay = stay ?? { checkIn: tonight, checkOut: addDays(tonight, 1) };
  return Promise.all(
    hotel.roomTypes.map(async (roomType) => {
      const [totalRooms, availableRooms, rooms] = await Promise.all([
        prisma.room.count({ where: { roomTypeId: roomType.id } }),
        stay ? countFreeRooms(prisma, roomType.id, stay) : countActiveRooms(prisma, roomType.id),
        listRoomSlots(prisma, roomType.id, slotStay),
      ]);
      const quote = stay ? quoteStay(roomType, roomType.dailyPricing ?? [], stay) : null;
      return {
        id: roomType.id,
        code: roomType.code,
        name: roomType.name,
        description: roomType.description,
        maxGuests: roomType.maxGuests,
        bedType: roomType.bedType,
        sizeSqFt: roomType.sizeSqFt,
        amenities: roomType.amenities,
        basePrice: Number(roomType.basePrice),
        weekendPrice: toNumber(roomType.weekendPrice),
        totalRooms,
        availableRooms,
        fitsParty: party.adults + party.children <= roomType.maxGuests * party.rooms && availableRooms >= party.rooms,
        rooms,
        quote: quote && { ...quote, taxAmount: taxOn(quote.subtotal), totalAmount: money(quote.subtotal + taxOn(quote.subtotal)) },
      };
    }),
  );
}

function summarise(hotel: HotelRow, offers: RoomTypeOffer[]): HotelSummary {
  const fitting = offers.filter((offer) => offer.fitsParty);
  const nightly = fitting.map((offer) => offer.quote?.averageRate ?? offer.basePrice);
  return {
    id: hotel.id,
    slug: hotel.slug,
    name: hotel.name,
    tagline: hotel.tagline,
    description: hotel.description,
    address: hotel.address,
    city: hotel.city,
    state: hotel.state,
    country: hotel.country,
    starRating: hotel.starRating,
    rating: Number(hotel.rating),
    reviewCount: hotel.reviewCount,
    amenities: hotel.amenities,
    currency: hotel.currency,
    fromPrice: nightly.length ? Math.min(...nightly) : null,
    roomTypeNames: offers.map((offer) => offer.name),
    totalRooms: offers.reduce((sum, offer) => sum + offer.totalRooms, 0),
    availableRooms: offers.reduce((sum, offer) => sum + offer.availableRooms, 0),
    coverImage: hotel.images.find((image) => image.isPrimary) ?? hotel.images[0] ?? null,
    updatedAt: hotel.updatedAt.toISOString(),
  };
}

/** Gallery order with the cover first, whatever its sort position. */
function galleryOf(hotel: HotelRow): HotelImageRow[] {
  return [...hotel.images].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.sortOrder - b.sortOrder);
}

/** Active hotels, most recently updated first, with prices and availability for the search. */
export async function searchHotels({ q, stay, party }: SearchOptions): Promise<HotelSummary[]> {
  const text = q?.trim();
  const hotels = await prisma.hotel.findMany({
    where: {
      isActive: true,
      ...(text && {
        OR: [
          { name: { contains: text, mode: "insensitive" } },
          { city: { contains: text, mode: "insensitive" } },
          { state: { contains: text, mode: "insensitive" } },
        ],
      }),
    },
    orderBy: { updatedAt: "desc" },
    include: hotelWithRoomTypes(stay),
  });
  return Promise.all(hotels.map(async (hotel) => summarise(hotel, await offersFor(hotel, stay, party))));
}

export async function getHotel(slug: string, stay: Stay | undefined, party: GuestParty): Promise<HotelDetail> {
  const hotel = await prisma.hotel.findUnique({ where: { slug }, include: hotelWithRoomTypes(stay) });
  if (!hotel || !hotel.isActive) throw new ApiError(404, "NOT_FOUND", "No such hotel");
  const roomTypes = await offersFor(hotel, stay, party);
  return { ...summarise(hotel, roomTypes), roomTypes, images: galleryOf(hotel) };
}

/** Hotel names and cities that contain the typed text, for the search box. */
export async function suggest(q: string, limit = 8): Promise<Suggestion[]> {
  const text = q.trim();
  if (!text) return [];
  const hotels = await prisma.hotel.findMany({
    where: {
      isActive: true,
      OR: [{ name: { contains: text, mode: "insensitive" } }, { city: { contains: text, mode: "insensitive" } }],
    },
    orderBy: { name: "asc" },
    select: { name: true, city: true, state: true, slug: true },
    take: limit * 2,
  });

  const cities = new Map<string, Suggestion>();
  const names: Suggestion[] = [];
  for (const hotel of hotels) {
    if (hotel.city.toLowerCase().includes(text.toLowerCase()) && !cities.has(hotel.city)) {
      cities.set(hotel.city, { type: "city", label: hotel.city, detail: hotel.state ? `${hotel.state}, India` : "City", value: hotel.city });
    }
    if (hotel.name.toLowerCase().includes(text.toLowerCase())) {
      names.push({ type: "hotel", label: hotel.name, detail: [hotel.city, hotel.state].filter(Boolean).join(", "), value: hotel.name });
    }
  }
  return [...cities.values(), ...names].slice(0, limit);
}

/**
 * Whether `rooms` physical rooms of a type are free for a stay. Read-only: the same question is asked
 * again inside the booking transaction, which is the answer that counts.
 */
export async function checkAvailability(
  slug: string,
  roomTypeId: string,
  stay: Stay,
  rooms: number,
  guest: { name?: string; email?: string } = {},
  roomIds: string[] = [],
): Promise<AvailabilityCheck> {
  const roomType = await prisma.roomType.findFirst({
    where: { id: roomTypeId, isActive: true, hotel: { slug, isActive: true } },
    include: { hotel: { select: { id: true, slug: true, name: true, currency: true } }, dailyPricing: { where: { date: { gte: stay.checkIn, lt: stay.checkOut } } } },
  });
  if (!roomType) throw new ApiError(404, "NOT_FOUND", "No such room type at this hotel");
  const availableRooms = await countFreeRooms(prisma, roomType.id, stay);
  // Specific rooms were chosen: each must still be free, not just enough rooms of the type.
  let unavailableRoomNumbers: string[] = [];
  if (roomIds.length > 0) {
    const [chosen, free] = await Promise.all([
      prisma.room.findMany({ where: { id: { in: roomIds }, roomTypeId: roomType.id }, select: { id: true, roomNumber: true } }),
      findFreeRoomsById(prisma, roomType.id, stay, roomIds),
    ]);
    if (chosen.length !== roomIds.length) throw new ApiError(400, "INVALID_REQUEST", "One of the chosen rooms is not of this room type");
    const freeIds = new Set(free.map((room) => room.id));
    unavailableRoomNumbers = chosen.filter((room) => !freeIds.has(room.id)).map((room) => room.roomNumber);
  }
  const available = availableRooms >= rooms && unavailableRoomNumbers.length === 0;
  if (!available) {
    const quote = quoteStay(roomType, roomType.dailyPricing, stay);
    const subtotal = money(quote.subtotal * rooms);
    await recordConflict({
      hotelId: roomType.hotel.id,
      roomTypeId: roomType.id,
      stay,
      requestedRooms: rooms,
      availableRooms,
      stage: "VALIDATION",
      reason:
        unavailableRoomNumbers.length > 0
          ? `Room ${unavailableRoomNumbers.join(", ")} chosen but already booked for those nights`
          : `${rooms} ${roomType.name} requested, ${availableRooms} free for those nights`,
      roomIds,
      currency: roomType.hotel.currency,
      quotedAmount: money(subtotal + taxOn(subtotal)),
      guestName: guest.name,
      guestEmail: guest.email,
    });
  }
  return {
    hotel: roomType.hotel,
    roomType: { id: roomType.id, name: roomType.name },
    checkIn: stay.checkIn.toISOString().slice(0, 10),
    checkOut: stay.checkOut.toISOString().slice(0, 10),
    requestedRooms: rooms,
    availableRooms,
    unavailableRoomNumbers,
    available,
  };
}
