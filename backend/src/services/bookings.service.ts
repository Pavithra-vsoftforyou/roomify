import { randomInt } from "node:crypto";
import { prisma } from "../config/database.js";
import { env } from "../config/env.js";
import { Prisma } from "../generated/prisma/client.js";
import type { BookingStatus } from "../generated/prisma/enums.js";
import { ApiError } from "../utils/api-error.js";
import { nightsBetween, toDateOnly, todayIn } from "../utils/dates.js";
import type { SessionClaims } from "../utils/jwt.js";
import { findFreeRooms, findFreeRoomsById, type Stay } from "./availability.service.js";
import { recordConflict, resolveConflictsFor } from "./conflicts.service.js";
import { money, quoteStay, taxOn } from "./pricing.service.js";

const MAX_NIGHTS = 30;
const CANCELLABLE: BookingStatus[] = ["PENDING", "CONFIRMED"];

export interface CreateBookingInput {
  roomTypeId: string;
  stay: Stay;
  adults: number;
  children: number;
  rooms: number;
  guestName: string;
  guestEmail: string;
  idempotencyKey: string;
  specialRequests?: string;
  /** The rooms the guest picked by number. Empty means any free rooms of the type. */
  roomIds?: string[];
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

const bookingInclude = {
  hotel: { select: { slug: true, name: true, city: true, state: true } },
  customer: { select: { firstName: true, lastName: true, email: true } },
  rooms: {
    orderBy: { createdAt: "asc" },
    select: { room: { select: { roomNumber: true } }, roomType: { select: { id: true, name: true, code: true } } },
  },
} satisfies Prisma.BookingInclude;

type BookingRow = Prisma.BookingGetPayload<{ include: typeof bookingInclude }>;

function toDetail(booking: BookingRow): BookingDetail {
  return {
    id: booking.id,
    reference: booking.reference,
    status: booking.status,
    hotel: booking.hotel,
    roomType: booking.rooms[0]?.roomType ?? null,
    roomNumbers: booking.rooms.map((line) => line.room.roomNumber),
    checkInDate: toDateOnly(booking.checkInDate),
    checkOutDate: toDateOnly(booking.checkOutDate),
    nights: nightsBetween(booking.checkInDate, booking.checkOutDate),
    adults: booking.adultCount,
    children: booking.childCount,
    rooms: booking.rooms.length,
    guestName: booking.guestName ?? `${booking.customer.firstName} ${booking.customer.lastName}`,
    guestEmail: booking.guestEmail ?? booking.customer.email,
    subtotal: Number(booking.subtotal),
    taxAmount: Number(booking.taxAmount),
    totalAmount: Number(booking.totalAmount),
    currency: booking.currency,
    idempotencyKey: booking.idempotencyKey,
    specialRequests: booking.specialRequests,
    createdAt: booking.createdAt.toISOString(),
    canCancel: CANCELLABLE.includes(booking.status),
  };
}

/** The guest profile behind a login, created on first use. */
async function customerFor(db: Prisma.TransactionClient | typeof prisma, session: SessionClaims): Promise<{ id: string }> {
  const linked = await db.customer.findUnique({ where: { userId: session.sub }, select: { id: true } });
  if (linked) return linked;
  const user = await db.user.findUnique({ where: { id: session.sub } });
  if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue");
  const byEmail = await db.customer.findUnique({ where: { email: user.email }, select: { id: true, userId: true } });
  if (byEmail && byEmail.userId === null) {
    return db.customer.update({ where: { id: byEmail.id }, data: { userId: user.id }, select: { id: true } });
  }
  return db.customer.create({ data: { userId: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName }, select: { id: true } });
}

/** RMF-1234-CH: four digits and the first two letters of the city. */
function makeReference(city: string): string {
  const code = city.replace(/[^a-z]/gi, "").slice(0, 2).toUpperCase().padEnd(2, "X");
  return `RMF-${randomInt(1000, 10_000)}-${code}`;
}

function isOverlapViolation(error: unknown): boolean {
  return error instanceof Error && error.message.includes("booking_rooms_no_overlap");
}

/**
 * Books `rooms` physical rooms of one type for the signed-in guest. Confirmed at once; payment is
 * recorded as due at the hotel until a gateway exists. Replaying the same idempotency key returns
 * the booking it made instead of a second one.
 */
export async function createBooking(session: SessionClaims, input: CreateBookingInput): Promise<{ booking: BookingDetail; created: boolean }> {
  const today = todayIn(env.APP_TIMEZONE);
  const nights = nightsBetween(input.stay.checkIn, input.stay.checkOut);
  if (input.stay.checkIn < today) throw new ApiError(400, "INVALID_DATES", "Check-in can't be in the past");
  if (nights < 1) throw new ApiError(400, "INVALID_DATES", "Check-out must be after check-in");
  if (nights > MAX_NIGHTS) throw new ApiError(400, "INVALID_DATES", `Stays are limited to ${MAX_NIGHTS} nights`);

  const customer = await customerFor(prisma, session);

  const replay = await prisma.booking.findUnique({ where: { idempotencyKey: input.idempotencyKey }, include: bookingInclude });
  if (replay) {
    if (replay.customerId !== customer.id) throw new ApiError(409, "IDEMPOTENCY_CONFLICT", "That request key belongs to another booking");
    return { booking: toDetail(replay), created: false };
  }

  const roomType = await prisma.roomType.findUnique({
    where: { id: input.roomTypeId },
    include: { hotel: true, dailyPricing: { where: { date: { gte: input.stay.checkIn, lt: input.stay.checkOut } } } },
  });
  if (!roomType || !roomType.isActive || !roomType.hotel.isActive) throw new ApiError(404, "NOT_FOUND", "No such room type");
  if (input.adults + input.children > roomType.maxGuests * input.rooms) {
    throw new ApiError(400, "TOO_MANY_GUESTS", `${roomType.name} sleeps ${roomType.maxGuests} per room`);
  }

  const quote = quoteStay(roomType, roomType.dailyPricing, input.stay);
  const subtotal = money(quote.subtotal * input.rooms);
  const taxAmount = taxOn(subtotal);
  const totalAmount = money(subtotal + taxAmount);
  const guestsPerRoom = Math.ceil((input.adults + input.children) / input.rooms);
  const conflictBase = {
    hotelId: roomType.hotelId,
    roomTypeId: roomType.id,
    stay: input.stay,
    requestedRooms: input.rooms,
    currency: roomType.hotel.currency,
    quotedAmount: totalAmount,
    customerId: customer.id,
    attemptKey: input.idempotencyKey,
    guestName: input.guestName,
    guestEmail: input.guestEmail,
  };
  let pickedRoomIds: string[] = [];
  let freeCount = 0;

  try {
    const booking = await prisma.$transaction(async (tx) => {
      // One booking of this room type at a time: a second guest waits here, then sees the first one's
      // rooms as taken. The EXCLUDE constraint on booking_rooms is the backstop if anything slips past.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${roomType.id}))`;
      const chosenIds = input.roomIds ?? [];
      if (chosenIds.length > 0) {
        if (chosenIds.length !== input.rooms) throw new ApiError(400, "INVALID_REQUEST", `Choose exactly ${input.rooms} ${input.rooms === 1 ? "room" : "rooms"}`);
        const chosen = await tx.room.findMany({ where: { id: { in: chosenIds }, roomTypeId: roomType.id }, select: { id: true, roomNumber: true } });
        if (chosen.length !== chosenIds.length) throw new ApiError(400, "INVALID_REQUEST", "One of the chosen rooms is not of this room type");
        const free = await findFreeRoomsById(tx, roomType.id, input.stay, chosenIds);
        pickedRoomIds = chosenIds;
        freeCount = free.length;
        const freeIds = new Set(free.map((room) => room.id));
        const taken = chosen.filter((room) => !freeIds.has(room.id)).map((room) => room.roomNumber);
        if (taken.length > 0) {
          throw new ApiError(
            409,
            "ROOM_UNAVAILABLE",
            `Room ${taken.join(", ")} at ${roomType.hotel.name} ${taken.length === 1 ? "is" : "are"} no longer available for ${toDateOnly(input.stay.checkIn)} to ${toDateOnly(input.stay.checkOut)}. Please choose another room`,
          );
        }
      }
      const freeRooms = chosenIds.length > 0 ? await findFreeRoomsById(tx, roomType.id, input.stay, chosenIds) : await findFreeRooms(tx, roomType.id, input.stay, input.rooms);
      pickedRoomIds = freeRooms.map((room) => room.id);
      freeCount = freeRooms.length;
      if (freeRooms.length < input.rooms) {
        const left = freeRooms.length === 0 ? "No" : `Only ${freeRooms.length}`;
        throw new ApiError(
          409,
          "ROOM_UNAVAILABLE",
          `${left} ${roomType.name} ${freeRooms.length === 1 ? "room is" : "rooms are"} left at ${roomType.hotel.name} for ${toDateOnly(input.stay.checkIn)} to ${toDateOnly(input.stay.checkOut)}`,
        );
      }

      let created: BookingRow | undefined;
      for (let attempt = 0; attempt < 5 && !created; attempt++) {
        try {
          created = await tx.booking.create({
            data: {
              reference: makeReference(roomType.hotel.city),
              customerId: customer.id,
              hotelId: roomType.hotelId,
              checkInDate: input.stay.checkIn,
              checkOutDate: input.stay.checkOut,
              guestCount: input.adults + input.children,
              adultCount: input.adults,
              childCount: input.children,
              guestName: input.guestName,
              guestEmail: input.guestEmail.toLowerCase(),
              status: "CONFIRMED",
              subtotal,
              taxAmount,
              totalAmount,
              currency: roomType.hotel.currency,
              idempotencyKey: input.idempotencyKey,
              specialRequests: input.specialRequests || null,
              rooms: {
                create: freeRooms.map((room) => ({
                  roomId: room.id,
                  roomTypeId: roomType.id,
                  checkInDate: input.stay.checkIn,
                  checkOutDate: input.stay.checkOut,
                  guestCount: guestsPerRoom,
                  nightlyRate: quote.averageRate,
                  nights,
                  lineTotal: quote.subtotal,
                })),
              },
              payments: {
                create: {
                  customerId: customer.id,
                  amount: totalAmount,
                  currency: roomType.hotel.currency,
                  method: "PAY_AT_HOTEL",
                  status: "PENDING",
                  idempotencyKey: `pay_${input.idempotencyKey}`,
                },
              },
            },
            include: bookingInclude,
          });
        } catch (error) {
          // Only a clashing reference is retried; anything else is real.
          const isReferenceClash =
            error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002" && String(error.meta?.target).includes("reference");
          if (!isReferenceClash) throw error;
        }
      }
      if (!created) throw new ApiError(500, "INTERNAL_ERROR", "Could not assign a booking reference");

      await tx.inventory.updateMany({
        where: { roomTypeId: roomType.id, date: { gte: input.stay.checkIn, lt: input.stay.checkOut } },
        data: { bookedRooms: { increment: input.rooms } },
      });
      await tx.auditLog.create({
        data: {
          userId: session.sub,
          action: "CREATE",
          entityType: "bookings",
          entityId: created.id,
          after: { reference: created.reference, rooms: freeRooms.map((room) => room.roomNumber), totalAmount },
        },
      });
      return created;
    });
    await resolveConflictsFor(input.guestEmail, roomType.hotelId, input.stay);
    return { booking: toDetail(booking), created: true };
  } catch (error) {
    if (isOverlapViolation(error)) {
      // Two transactions picked the same room; the database kept the first. Logged as caught at confirmation.
      await recordConflict({ ...conflictBase, availableRooms: Math.max(0, freeCount - 1), stage: "CONFIRMATION", roomIds: pickedRoomIds, reason: "Room taken by a concurrent booking; refused by the overlap constraint" });
      throw new ApiError(409, "ROOM_UNAVAILABLE", "Those rooms were just taken. Please choose again");
    }
    if (error instanceof ApiError && error.code === "ROOM_UNAVAILABLE") {
      await recordConflict({ ...conflictBase, availableRooms: freeCount, stage: "CONFIRMATION", roomIds: pickedRoomIds, reason: error.message });
    }
    throw error;
  }
}

/** Every booking of the signed-in guest, newest first. Nobody else's. */
export async function listMyBookings(session: SessionClaims): Promise<BookingDetail[]> {
  const customer = await prisma.customer.findUnique({ where: { userId: session.sub }, select: { id: true } });
  if (!customer) return [];
  const bookings = await prisma.booking.findMany({
    where: { customerId: customer.id },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    include: bookingInclude,
  });
  return bookings.map(toDetail);
}

/** One of the signed-in guest's bookings by reference. Another guest's reference reads as missing. */
export async function getMyBooking(session: SessionClaims, reference: string): Promise<BookingDetail> {
  const booking = await prisma.booking.findFirst({
    where: { reference, customer: { userId: session.sub } },
    include: bookingInclude,
  });
  if (!booking) throw new ApiError(404, "NOT_FOUND", "No such booking");
  return toDetail(booking);
}

/** Cancels one of the signed-in guest's bookings. The database trigger releases its rooms. */
export async function cancelMyBooking(session: SessionClaims, bookingId: string): Promise<BookingDetail> {
  const booking = await prisma.booking.findFirst({ where: { id: bookingId, customer: { userId: session.sub } } });
  if (!booking) throw new ApiError(404, "NOT_FOUND", "No such booking");
  if (!CANCELLABLE.includes(booking.status)) {
    throw new ApiError(409, "NOT_CANCELLABLE", `A ${booking.status.toLowerCase().replace("_", " ")} booking can't be cancelled`);
  }

  const roomCount = await prisma.bookingRoom.count({ where: { bookingId: booking.id, releasedAt: null } });
  const [updated] = await prisma.$transaction([
    prisma.booking.update({
      where: { id: booking.id },
      data: { status: "CANCELLED", cancelledAt: new Date(), cancellationReason: "Cancelled by guest" },
      include: bookingInclude,
    }),
    prisma.inventory.updateMany({
      where: { hotelId: booking.hotelId, date: { gte: booking.checkInDate, lt: booking.checkOutDate }, bookedRooms: { gte: roomCount } },
      data: { bookedRooms: { decrement: roomCount } },
    }),
    prisma.payment.updateMany({ where: { bookingId: booking.id, status: "PENDING" }, data: { status: "FAILED", failureReason: "Booking cancelled" } }),
    prisma.auditLog.create({
      data: {
        userId: session.sub,
        action: "STATUS_CHANGE",
        entityType: "bookings",
        entityId: booking.id,
        before: { status: booking.status },
        after: { status: "CANCELLED" },
      },
    }),
  ]);
  return toDetail(updated);
}
