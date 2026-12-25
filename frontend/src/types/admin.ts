import type { HotelImage } from "@/types/api";

export type { HotelImage };

import type { BookingStatus } from "@/types/api";

export type RoomStatus = "ACTIVE" | "MAINTENANCE" | "OUT_OF_SERVICE";
export type ConflictStage = "VALIDATION" | "CONFIRMATION";
export type ConflictStatus = "PREVENTED" | "RESOLVED";
export type SortDir = "asc" | "desc";

export interface PageMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  sort: string;
  dir: SortDir;
}

export interface Paged<T> {
  rows: T[];
  meta: PageMeta;
}

export interface DashboardStats {
  year: number;
  month: number | null;
  periodStart: string;
  periodEnd: string;
  totalHotels: number;
  totalRooms: number;
  availableRoomsToday: number;
  totalBookings: number;
  totalRevenue: number;
  currency: string;
  revenueByCurrency: { currency: string; amount: number }[];
  series: ChartSeries;
  availableYears: number[];
}

export interface ChartPoint {
  /** "Jan" for a month, "1" to "31" for a day. */
  label: string;
  /** Full name for tooltips. */
  title: string;
  bookings: number;
  revenue: number;
}

export interface ChartSeries {
  kind: "month" | "day";
  points: ChartPoint[];
}

export interface AdminHotel {
  id: string;
  images: HotelImage[];
  slug: string;
  name: string;
  address: string;
  city: string;
  state: string | null;
  country: string;
  starRating: number;
  rating: number;
  currency: string;
  tagline: string | null;
  isActive: boolean;
  roomCount: number;
  fromPrice: number | null;
  createdAt: string;
}

export interface CityOption {
  name: string;
  country: string;
  hotels: number;
}

export interface RoomTypeOption {
  id: string;
  hotelId: string;
  name: string;
  code: string;
  maxGuests: number;
  sizeSqFt: number | null;
  basePrice: number;
  amenities: string[];
}

export interface AdminRoom {
  id: string;
  roomNumber: string;
  floor: number | null;
  status: RoomStatus;
  facilities: string[];
  occupiedToday: boolean;
  hotel: { id: string; name: string; currency: string };
  roomType: { id: string; name: string; code: string; maxGuests: number; sizeSqFt: number | null; basePrice: number };
  createdAt: string;
}

export interface AdminBooking {
  id: string;
  reference: string;
  status: BookingStatus;
  customerName: string;
  customerEmail: string;
  hotel: { id: string; name: string };
  roomTypeName: string | null;
  roomNumbers: string[];
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  adults: number;
  children: number;
  totalAmount: number;
  currency: string;
  createdAt: string;
}

export interface AdminCustomer {
  id: string;
  name: string;
  email: string;
  hasAccount: boolean;
  totalBookings: number;
  totalSpent: number;
  currency: string;
  joinedAt: string;
}

export interface PricingRow {
  roomTypeId: string;
  hotel: { id: string; name: string; currency: string };
  name: string;
  code: string;
  basePrice: number;
  weekendPrice: number | null;
  peakRate: number | null;
  peakNights: number;
}

export interface InventoryCell {
  date: string;
  total: number;
  booked: number;
  blocked: number;
  available: number;
}

export interface InventoryRow {
  roomTypeId: string;
  hotelName: string;
  roomTypeName: string;
  code: string;
  cells: InventoryCell[];
}

export interface InventoryResult extends Paged<InventoryRow> {
  days: string[];
}

export interface ConflictRow {
  id: string;
  stage: ConflictStage;
  status: ConflictStatus;
  reason: string;
  detectedAt: string;
  resolvedAt: string | null;
  hotel: { id: string; name: string };
  roomType: { id: string; name: string; code: string };
  roomNumber: string | null;
  attemptKey: string | null;
  customerName: string | null;
  customerEmail: string | null;
  checkInDate: string;
  checkOutDate: string;
  requestedRooms: number;
  availableRooms: number;
  quotedAmount: number | null;
  currency: string;
  conflictStart: string;
  conflictEnd: string;
  conflictingBooking: {
    id: string;
    reference: string;
    status: BookingStatus;
    guestName: string;
    guestEmail: string;
    checkInDate: string;
    checkOutDate: string;
    roomNumbers: string[];
    totalAmount: number;
    currency: string;
  } | null;
}
