export type BookingStatus = "PENDING" | "CONFIRMED" | "CHECKED_IN" | "CHECKED_OUT" | "CANCELLED";

export interface DashboardSummary {
  totalHotels: number;
  totalRooms: number;
  availableRooms: number;
  totalBookings: number;
  /** The night that `availableRooms` refers to, as YYYY-MM-DD. */
  availabilityDate: string;
}

export interface RecentBooking {
  id: string;
  reference: string;
  customerName: string;
  hotelName: string;
  roomNumber: string;
  checkInDate: string;
  checkOutDate: string;
  /** Decimal string, such as "480.00". */
  totalAmount: string;
  currency: string;
  status: BookingStatus;
}
