export type BookingStatus = "PENDING" | "CONFIRMED" | "CHECKED_IN" | "CHECKED_OUT" | "CANCELLED" | "NO_SHOW";

/** The signed-in person, as the API describes them. */
export interface SessionUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: "ADMIN" | "STAFF" | "CUSTOMER";
}

export interface Suggestion {
  type: "hotel" | "city";
  label: string;
  detail: string;
  value: string;
}

export interface NightRate {
  date: string;
  rate: number;
}

/** Per room, for the searched dates. */
export interface StayQuote {
  nightCount: number;
  averageRate: number;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  nights: NightRate[];
}

export type RoomSlotStatus = "available" | "booked" | "unavailable";

/** One physical room of a type, with its state for the searched stay. */
export interface RoomSlot {
  id: string;
  roomNumber: string;
  floor: number | null;
  facilities: string[];
  status: RoomSlotStatus;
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
  availableRooms: number;
  fitsParty: boolean;
  rooms: RoomSlot[];
  quote: StayQuote | null;
}

/** A hotel photo, served from the API's /uploads folder through the frontend. */
export interface HotelImage {
  id: string;
  url: string;
  altText: string | null;
  sortOrder: number;
  isPrimary: boolean;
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
  fromPrice: number | null;
  roomTypeNames: string[];
  totalRooms: number;
  availableRooms: number;
  coverImage: HotelImage | null;
  updatedAt: string;
}

export interface HotelDetail extends HotelSummary {
  roomTypes: RoomTypeOffer[];
  /** Gallery order, cover first. */
  images: HotelImage[];
}

export interface AvailabilityCheck {
  hotel: { slug: string; name: string };
  roomType: { id: string; name: string };
  checkIn: string;
  checkOut: string;
  requestedRooms: number;
  availableRooms: number;
  /** Chosen rooms that are no longer free, by door number. */
  unavailableRoomNumbers: string[];
  available: boolean;
}

export interface BookingDetail {
  id: string;
  reference: string;
  status: BookingStatus;
  hotel: { slug: string; name: string; city: string; state: string | null };
  roomType: { id: string; name: string; code: string } | null;
  roomNumbers: string[];
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  adults: number;
  children: number;
  rooms: number;
  guestName: string;
  guestEmail: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  currency: string;
  idempotencyKey: string | null;
  specialRequests: string | null;
  createdAt: string;
  canCancel: boolean;
}

/** Error body every API failure carries. */
export interface ApiErrorBody {
  error: { code: string; message: string };
}
