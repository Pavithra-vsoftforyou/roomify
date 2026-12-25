import { prisma } from "../config/database.js";
import { Prisma } from "../generated/prisma/client.js";
import type { BookingStatus, ConflictStage, ConflictStatus } from "../generated/prisma/enums.js";
import { toDateOnly } from "../utils/dates.js";
import { pageMeta, skipOf, sortOf, type Paged, type Paging } from "../utils/paging.js";
import { ROOM_HOLDING_STATUSES, type Stay } from "./availability.service.js";

export interface ConflictInput {
  hotelId: string;
  roomTypeId: string;
  stay: Stay;
  requestedRooms: number;
  availableRooms: number;
  stage: ConflictStage;
  reason: string;
  currency: string;
  quotedAmount?: number;
  customerId?: string;
  attemptKey?: string;
  guestName?: string;
  guestEmail?: string;
  /** Rooms the attempt had picked before the database refused them. */
  roomIds?: string[];
}

/**
 * Writes one row to the double-booking log. Never throws: a failure to log must not change the
 * answer the guest gets.
 */
export async function recordConflict(input: ConflictInput): Promise<void> {
  try {
    // The booking standing in the way: holds a room of this type on at least one requested night.
    const blocker = await prisma.bookingRoom.findFirst({
      where: {
        roomTypeId: input.roomTypeId,
        releasedAt: null,
        booking: { status: { in: ROOM_HOLDING_STATUSES } },
        checkInDate: { lt: input.stay.checkOut },
        checkOutDate: { gt: input.stay.checkIn },
        ...(input.roomIds?.length ? { roomId: { in: input.roomIds } } : {}),
      },
      orderBy: { booking: { createdAt: "desc" } },
      select: { bookingId: true, roomId: true, checkInDate: true, checkOutDate: true },
    });
    const conflictStart = blocker && blocker.checkInDate > input.stay.checkIn ? blocker.checkInDate : input.stay.checkIn;
    const conflictEnd = blocker && blocker.checkOutDate < input.stay.checkOut ? blocker.checkOutDate : input.stay.checkOut;
    await prisma.bookingConflict.create({
      data: {
        hotelId: input.hotelId,
        roomTypeId: input.roomTypeId,
        roomId: blocker?.roomId ?? input.roomIds?.[0] ?? null,
        conflictingBookingId: blocker?.bookingId ?? null,
        customerId: input.customerId ?? null,
        attemptKey: input.attemptKey ?? null,
        guestName: input.guestName ?? null,
        guestEmail: input.guestEmail?.toLowerCase() ?? null,
        checkInDate: input.stay.checkIn,
        checkOutDate: input.stay.checkOut,
        requestedRooms: input.requestedRooms,
        availableRooms: input.availableRooms,
        quotedAmount: input.quotedAmount ?? null,
        currency: input.currency,
        stage: input.stage,
        reason: input.reason.slice(0, 255),
        conflictStart,
        conflictEnd,
      },
    });
  } catch (error) {
    console.error("Could not record booking conflict:", error);
  }
}

/** When a guest who was refused later books something for those dates, their log rows are marked resolved. */
export async function resolveConflictsFor(guestEmail: string, hotelId: string, stay: Stay): Promise<void> {
  try {
    await prisma.bookingConflict.updateMany({
      where: {
        status: "PREVENTED",
        hotelId,
        guestEmail: guestEmail.toLowerCase(),
        checkInDate: { lt: stay.checkOut },
        checkOutDate: { gt: stay.checkIn },
      },
      data: { status: "RESOLVED", resolvedAt: new Date() },
    });
  } catch (error) {
    console.error("Could not resolve booking conflicts:", error);
  }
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

export interface ConflictFilters {
  hotelId?: string;
  room?: string;
  from?: Date;
  to?: Date;
  status?: ConflictStatus;
  stage?: ConflictStage;
}

const CONFLICT_SORTS = ["detectedAt", "checkInDate", "hotel", "status", "stage", "quotedAmount"] as const;

export async function listConflicts(filters: ConflictFilters, paging: Paging): Promise<Paged<ConflictRow>> {
  const where: Prisma.BookingConflictWhereInput = {
    ...(filters.hotelId && { hotelId: filters.hotelId }),
    ...(filters.status && { status: filters.status }),
    ...(filters.stage && { stage: filters.stage }),
    ...(filters.room && { room: { roomNumber: { contains: filters.room, mode: "insensitive" } } }),
    ...(filters.from && { checkOutDate: { gt: filters.from } }),
    ...(filters.to && { checkInDate: { lt: filters.to } }),
  };
  const { sort, dir } = sortOf(paging, CONFLICT_SORTS, "detectedAt", "desc");
  const orderBy: Prisma.BookingConflictOrderByWithRelationInput = sort === "hotel" ? { hotel: { name: dir } } : { [sort]: dir };

  const [total, rows] = await prisma.$transaction([
    prisma.bookingConflict.count({ where }),
    prisma.bookingConflict.findMany({
      where,
      orderBy: [orderBy, { id: "desc" }],
      skip: skipOf(paging),
      take: paging.pageSize,
      include: {
        hotel: { select: { id: true, name: true } },
        roomType: { select: { id: true, name: true, code: true } },
        room: { select: { roomNumber: true } },
        customer: { select: { firstName: true, lastName: true, email: true } },
        conflictingBooking: {
          select: {
            id: true,
            reference: true,
            status: true,
            guestName: true,
            guestEmail: true,
            checkInDate: true,
            checkOutDate: true,
            totalAmount: true,
            currency: true,
            customer: { select: { firstName: true, lastName: true, email: true } },
            rooms: { select: { room: { select: { roomNumber: true } } }, orderBy: { createdAt: "asc" } },
          },
        },
      },
    }),
  ]);

  return {
    rows: rows.map((row) => ({
      id: row.id,
      stage: row.stage,
      status: row.status,
      reason: row.reason,
      detectedAt: row.detectedAt.toISOString(),
      resolvedAt: row.resolvedAt?.toISOString() ?? null,
      hotel: row.hotel,
      roomType: row.roomType,
      roomNumber: row.room?.roomNumber ?? null,
      attemptKey: row.attemptKey,
      customerName: row.guestName ?? (row.customer ? `${row.customer.firstName} ${row.customer.lastName}` : null),
      customerEmail: row.guestEmail ?? row.customer?.email ?? null,
      checkInDate: toDateOnly(row.checkInDate),
      checkOutDate: toDateOnly(row.checkOutDate),
      requestedRooms: row.requestedRooms,
      availableRooms: row.availableRooms,
      quotedAmount: row.quotedAmount === null ? null : Number(row.quotedAmount),
      currency: row.currency,
      conflictStart: toDateOnly(row.conflictStart),
      conflictEnd: toDateOnly(row.conflictEnd),
      conflictingBooking: row.conflictingBooking
        ? {
            id: row.conflictingBooking.id,
            reference: row.conflictingBooking.reference,
            status: row.conflictingBooking.status,
            guestName: row.conflictingBooking.guestName ?? `${row.conflictingBooking.customer.firstName} ${row.conflictingBooking.customer.lastName}`,
            guestEmail: row.conflictingBooking.guestEmail ?? row.conflictingBooking.customer.email,
            checkInDate: toDateOnly(row.conflictingBooking.checkInDate),
            checkOutDate: toDateOnly(row.conflictingBooking.checkOutDate),
            roomNumbers: row.conflictingBooking.rooms.map((line) => line.room.roomNumber),
            totalAmount: Number(row.conflictingBooking.totalAmount),
            currency: row.conflictingBooking.currency,
          }
        : null,
    })),
    meta: pageMeta(paging, total, sort, dir),
  };
}
