// Adds made-up sample data so the dashboard has something to show in development.
import { prisma } from "../src/config/database.js";
import { env } from "../src/config/env.js";
import type { BookingStatus, RoomType } from "../src/generated/prisma/enums.js";
import { todayIn } from "../src/utils/dates.js";

const CURRENCY = "USD";

const HOTELS = [
  { name: "Harbour View Hotel", address: "12 Quay Street", city: "Port Ellery", country: "Sampleland", floors: 3 },
  { name: "The Linden House", address: "48 Linden Avenue", city: "Marlow Heights", country: "Sampleland", floors: 2 },
  { name: "Cedar Ridge Lodge", address: "5 Ridge Road", city: "North Cedar", country: "Sampleland", floors: 2 },
];

const ROOMS_PER_FLOOR: { type: RoomType; capacity: number; price: number }[] = [
  { type: "SINGLE", capacity: 1, price: 80 },
  { type: "DOUBLE", capacity: 2, price: 120 },
  { type: "TWIN", capacity: 2, price: 125 },
  { type: "SUITE", capacity: 4, price: 260 },
];

const CUSTOMERS = [
  ["Asha", "Example"],
  ["Ben", "Sample"],
  ["Chloe", "Placeholder"],
  ["Dev", "Testcase"],
  ["Elena", "Mockford"],
  ["Farid", "Demo"],
] as const;

/** `room` is an index into the created rooms; days are relative to today. */
const BOOKINGS: { customer: number; room: number; from: number; to: number; guests: number; status: BookingStatus }[] = [
  { customer: 0, room: 1, from: -9, to: -6, guests: 2, status: "CHECKED_OUT" },
  { customer: 1, room: 13, from: -5, to: -2, guests: 2, status: "CHECKED_OUT" },
  { customer: 2, room: 3, from: -2, to: 2, guests: 3, status: "CHECKED_IN" },
  { customer: 3, room: 6, from: -1, to: 1, guests: 2, status: "CHECKED_IN" },
  { customer: 4, room: 17, from: 0, to: 3, guests: 2, status: "CONFIRMED" },
  { customer: 5, room: 21, from: 0, to: 2, guests: 1, status: "CANCELLED" },
  { customer: 0, room: 15, from: 0, to: 4, guests: 4, status: "PENDING" },
  { customer: 1, room: 24, from: 6, to: 9, guests: 1, status: "CONFIRMED" },
  { customer: 2, room: 9, from: 14, to: 16, guests: 2, status: "PENDING" },
];

const DAY_MS = 24 * 60 * 60 * 1000;

async function seed(): Promise<void> {
  if (env.NODE_ENV === "production") {
    throw new Error("Sample data must not be added to a production database.");
  }
  if ((await prisma.hotel.count()) > 0) {
    console.log("The database already has hotels, so no sample data was added.");
    return;
  }

  const today = todayIn(env.APP_TIMEZONE).getTime();

  await prisma.$transaction(async (tx) => {
    const rooms: { id: string; price: number }[] = [];

    for (const { floors, ...hotelData } of HOTELS) {
      const hotel = await tx.hotel.create({ data: { ...hotelData, currency: CURRENCY } });
      for (let floor = 1; floor <= floors; floor++) {
        for (const [index, { type, capacity, price }] of ROOMS_PER_FLOOR.entries()) {
          const room = await tx.room.create({
            data: {
              hotelId: hotel.id,
              roomNumber: `${floor}0${index + 1}`,
              type,
              capacity,
              pricePerNight: price,
              // One room under maintenance shows that such rooms don't count as available.
              status: rooms.length === 10 ? "MAINTENANCE" : "ACTIVE",
            },
          });
          rooms.push({ id: room.id, price });
        }
      }
    }

    const customers = [];
    for (const [firstName, lastName] of CUSTOMERS) {
      const email = `${firstName}.${lastName}@example.com`.toLowerCase();
      customers.push(await tx.customer.create({ data: { firstName, lastName, email } }));
    }

    for (const [index, booking] of BOOKINGS.entries()) {
      const room = rooms[booking.room];
      const customer = customers[booking.customer];
      if (!room || !customer) throw new Error(`Sample booking ${index + 1} points at missing data.`);

      await tx.booking.create({
        data: {
          reference: `SAMPLE-${String(index + 1).padStart(4, "0")}`,
          customerId: customer.id,
          roomId: room.id,
          checkInDate: new Date(today + booking.from * DAY_MS),
          checkOutDate: new Date(today + booking.to * DAY_MS),
          guestCount: booking.guests,
          totalAmount: room.price * (booking.to - booking.from),
          currency: CURRENCY,
          status: booking.status,
          // Spread creation times so "most recent" has a clear order.
          createdAt: new Date(Date.now() - (BOOKINGS.length - index) * 60 * 60 * 1000),
        },
      });
    }

    console.log(`Added ${HOTELS.length} hotels, ${rooms.length} rooms, ${customers.length} customers and ${BOOKINGS.length} bookings.`);
  });
}

try {
  await seed();
} catch (error) {
  console.error("Seeding failed:", error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
