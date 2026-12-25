/** Shared shapes used by pages and components. API response shapes live in ./api. */
export type { BookingStatus } from "./api";
import type { BookingStatus } from "./api";

export type RoomType = "SINGLE" | "DOUBLE" | "TWIN" | "SUITE" | "FAMILY";
export type RoomStatus = "ACTIVE" | "MAINTENANCE";
export type UserRole = "CUSTOMER" | "ADMIN";
/** Picks the gradient used on a property's thumbnail and banner. */
export type HotelTheme = "azure" | "heritage" | "skyline";

export interface Hotel {
  id: string;
  name: string;
  address: string;
  city: string;
  /** State, shown after the city. */
  region: string;
  country: string;
  phone?: string;
  email?: string;
  /** ISO 4217 code used for this hotel's room prices. */
  currency: string;
  description: string;
  theme: HotelTheme;
  /** Short collection label on cards, such as "Luxury Collection". */
  tag: string;
  starCategory: 3 | 4 | 5;
  /** 1 to 5. */
  rating: number;
  roomCount: number;
  verifiedStays: number;
  amenities: string[];
}

export interface Room {
  id: string;
  hotelId: string;
  roomNumber: string;
  /** Display name, such as "Deluxe Room". */
  name: string;
  type: RoomType;
  capacity: number;
  pricePerNight: number;
  /** Charged for Friday and Saturday nights. Falls back to pricePerNight. */
  weekendPricePerNight?: number;
  status: RoomStatus;
  features: string[];
  /** Whether live inventory has the room free for the searched dates. */
  isAvailable: boolean;
}

export interface Booking {
  id: string;
  reference: string;
  customerId: string;
  roomId: string;
  /** YYYY-MM-DD */
  checkInDate: string;
  /** YYYY-MM-DD */
  checkOutDate: string;
  guestCount: number;
  guestName: string;
  totalAmount: number;
  currency: string;
  status: BookingStatus;
  /** The key sent with the create request, so a retry can't double-book. */
  idempotencyKey: string;
  hotelName: string;
  roomNumber: string;
  roomName: string;
}

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
}
