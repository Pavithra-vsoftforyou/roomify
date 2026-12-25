import { prisma } from "../config/database.js";
import { env } from "../config/env.js";
import type { BookingStatus } from "../generated/prisma/enums.js";
import { toDateOnly, todayIn } from "../utils/dates.js";

/** Bookings in these states hold their room for the booked nights. */
const ROOM_HOLDING_STATUSES: BookingStatus[] = ["PENDING", "CONFIRMED", "CHECKED_IN"];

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
  /** Decimal string, so no precision is lost in JSON. */
  totalAmount: string;
  currency: string;
  status: BookingStatus;
}

export async function getSummary(): Promise<DashboardSummary> {
  const today = todayIn(env.APP_TIMEZONE);

  const [totalHotels, totalRooms, availableRooms, totalBookings] = await prisma.$transaction([
    prisma.hotel.count(),
    prisma.room.count(),
    prisma.room.count({
      where: {
        status: "ACTIVE",
        bookings: {
          none: {
            status: { in: ROOM_HOLDING_STATUSES },
            checkInDate: { lte: today },
            // The room is free again on the check-out date.
            checkOutDate: { gt: today },
          },
        },
      },
    }),
    prisma.booking.count(),
  ]);

  return { totalHotels, totalRooms, availableRooms, totalBookings, availabilityDate: toDateOnly(today) };
}

export async function getRecentBookings(limit: number): Promise<RecentBooking[]> {
  const bookings = await prisma.booking.findMany({
    take: limit,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      id: true,
      reference: true,
      checkInDate: true,
      checkOutDate: true,
      totalAmount: true,
      currency: true,
      status: true,
      customer: { select: { firstName: true, lastName: true } },
      room: { select: { roomNumber: true, hotel: { select: { name: true } } } },
    },
  });

  return bookings.map((booking) => ({
    id: booking.id,
    reference: booking.reference,
    customerName: `${booking.customer.firstName} ${booking.customer.lastName}`,
    hotelName: booking.room.hotel.name,
    roomNumber: booking.room.roomNumber,
    checkInDate: toDateOnly(booking.checkInDate),
    checkOutDate: toDateOnly(booking.checkOutDate),
    totalAmount: booking.totalAmount.toFixed(2),
    currency: booking.currency,
    status: booking.status,
  }));
}
