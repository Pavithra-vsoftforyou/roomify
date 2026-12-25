import { prisma } from "../config/database.js";
import { env } from "../config/env.js";
import type { BookingStatus } from "../generated/prisma/enums.js";
import { toDateOnly, todayIn } from "../utils/dates.js";

/** Bookings in these states hold their rooms for the booked nights. */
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
  /** All rooms on this booking, e.g. "101" or "101, 102". */
  roomNumbers: string;
  checkInDate: string;
  checkOutDate: string;
  /** Decimal string so no precision is lost in JSON. */
  totalAmount: string;
  currency: string;
  status: BookingStatus;
}

export async function getSummary(): Promise<DashboardSummary> {
  const today = todayIn(env.APP_TIMEZONE);

  const [totalHotels, totalRooms, availableRooms, totalBookings] = await prisma.$transaction([
    prisma.hotel.count({ where: { isActive: true } }),
    prisma.room.count({ where: { status: "ACTIVE" } }),
    prisma.room.count({
      where: {
        status: "ACTIVE",
        bookingRooms: {
          none: {
            releasedAt: null,
            booking: { status: { in: ROOM_HOLDING_STATUSES } },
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
      hotel: { select: { name: true } },
      rooms: {
        select: { room: { select: { roomNumber: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  return bookings.map((booking) => ({
    id: booking.id,
    reference: booking.reference,
    customerName: `${booking.customer.firstName} ${booking.customer.lastName}`,
    hotelName: booking.hotel.name,
    roomNumbers: booking.rooms.map((br) => br.room.roomNumber).join(", "),
    checkInDate: toDateOnly(booking.checkInDate),
    checkOutDate: toDateOnly(booking.checkOutDate),
    totalAmount: booking.totalAmount.toFixed(2),
    currency: booking.currency,
    status: booking.status,
  }));
}
