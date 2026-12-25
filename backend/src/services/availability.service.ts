import type { Prisma } from "../generated/prisma/client.js";
import type { BookingStatus } from "../generated/prisma/enums.js";
import { prisma } from "../config/database.js";

/** Bookings in these states hold their rooms for the booked nights. */
export const ROOM_HOLDING_STATUSES: BookingStatus[] = ["PENDING", "CONFIRMED", "CHECKED_IN"];

export interface Stay {
  checkIn: Date;
  checkOut: Date;
}

type Db = typeof prisma | Prisma.TransactionClient;

/** Rooms of a type that are in service and not held on any night of the stay. */
function freeRoomsWhere(roomTypeId: string, stay: Stay): Prisma.RoomWhereInput {
  return {
    roomTypeId,
    status: "ACTIVE",
    bookingRooms: {
      none: {
        releasedAt: null,
        booking: { status: { in: ROOM_HOLDING_STATUSES } },
        // Overlap: the other stay starts before this one ends and ends after it starts.
        checkInDate: { lt: stay.checkOut },
        checkOutDate: { gt: stay.checkIn },
      },
    },
  };
}

export function countFreeRooms(db: Db, roomTypeId: string, stay: Stay): Promise<number> {
  return db.room.count({ where: freeRoomsWhere(roomTypeId, stay) });
}

/** Up to `take` free rooms, lowest door number first. The EXCLUDE constraint settles any race. */
export function findFreeRooms(db: Db, roomTypeId: string, stay: Stay, take: number): Promise<{ id: string; roomNumber: string }[]> {
  return db.room.findMany({
    where: freeRoomsWhere(roomTypeId, stay),
    orderBy: { roomNumber: "asc" },
    take,
    select: { id: true, roomNumber: true },
  });
}

/** The chosen rooms that are still free for the stay. Fewer than asked means one of them was taken. */
export function findFreeRoomsById(db: Db, roomTypeId: string, stay: Stay, roomIds: string[]): Promise<{ id: string; roomNumber: string }[]> {
  return db.room.findMany({
    where: { ...freeRoomsWhere(roomTypeId, stay), id: { in: roomIds } },
    orderBy: { roomNumber: "asc" },
    select: { id: true, roomNumber: true },
  });
}

export type RoomSlotStatus = "available" | "booked" | "unavailable";

export interface RoomSlot {
  id: string;
  roomNumber: string;
  floor: number | null;
  facilities: string[];
  /** booked: held by a booking on at least one night of the stay. unavailable: out of service. */
  status: RoomSlotStatus;
}

/** Every room of a type with its state for the stay (or for tonight when no dates were given), door number order. */
export async function listRoomSlots(db: Db, roomTypeId: string, stay: Stay): Promise<RoomSlot[]> {
  const rooms = await db.room.findMany({
    where: { roomTypeId },
    orderBy: { roomNumber: "asc" },
    select: {
      id: true,
      roomNumber: true,
      floor: true,
      facilities: true,
      status: true,
      bookingRooms: {
        where: { releasedAt: null, booking: { status: { in: ROOM_HOLDING_STATUSES } }, checkInDate: { lt: stay.checkOut }, checkOutDate: { gt: stay.checkIn } },
        select: { id: true },
        take: 1,
      },
    },
  });
  return rooms.map((room) => ({
    id: room.id,
    roomNumber: room.roomNumber,
    floor: room.floor,
    facilities: room.facilities,
    status: room.status !== "ACTIVE" ? "unavailable" : room.bookingRooms.length > 0 ? "booked" : "available",
  }));
}

/** Rooms of a type that are in service, regardless of dates. */
export function countActiveRooms(db: Db, roomTypeId: string): Promise<number> {
  return db.room.count({ where: { roomTypeId, status: "ACTIVE" } });
}
