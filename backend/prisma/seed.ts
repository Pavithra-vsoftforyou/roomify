// Adds made-up sample data so the console and the guest site have something to show in development.
// Run with `npm run db:seed`. It does nothing if the database already has hotels.
import { prisma } from "../src/config/database.js";
import { env } from "../src/config/env.js";
import type { BookingStatus, PaymentMethod, PaymentStatus, RoomStatus } from "../src/generated/prisma/enums.js";
import { todayIn } from "../src/utils/dates.js";
import { hashPassword } from "../src/utils/password.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const INVENTORY_DAYS = 60;

// Sample logins. Change these before anyone but you can reach the API.
const USERS = [
  { email: "admin@roomify.local", password: "Admin#Roomify2026", firstName: "Super", lastName: "Admin", role: "ADMIN" },
  { email: "frontdesk@roomify.local", password: "Staff#Roomify2026", firstName: "Front", lastName: "Desk", role: "STAFF" },
  { email: "aarav.sharma@example.com", password: "Guest#Roomify2026", firstName: "Aarav", lastName: "Sharma", role: "CUSTOMER" },
] as const;

const HOTELS = [
  {
    slug: "grand-azure",
    name: "Roomify Grand Azure",
    description: "Sea-facing luxury on the Chennai coast with a spa, fine dining and EV charging.",
    address: "12 Marina Beach Road",
    city: "Chennai",
    state: "Tamil Nadu",
    starRating: 5,
    tagline: "Luxury Collection",
    rating: 4.9,
    reviewCount: 342,
    amenities: ["Pool", "Spa", "High-Speed WiFi", "Fine Dining", "EV Charging"],
    roomTypes: [
      { code: "DLX", name: "Deluxe Room", maxGuests: 2, bedType: "King", sizeSqFt: 380, basePrice: 185, weekendPrice: 235, amenities: ["Sea View", "High-Speed WiFi", "Mini Bar"], rooms: ["101", "102", "103", "104"] },
      { code: "STE", name: "Suite Room", maxGuests: 3, bedType: "King + Sofa", sizeSqFt: 620, basePrice: 310, weekendPrice: 390, amenities: ["Jacuzzi", "Lounge Access", "Butler Service"], rooms: ["201", "202"] },
      { code: "DBL", name: "Double Room", maxGuests: 2, bedType: "Queen", sizeSqFt: 320, basePrice: 145, weekendPrice: 180, amenities: ["City View", "High-Speed WiFi"], rooms: ["301", "302", "303", "304"] },
    ],
  },
  {
    slug: "bookmesh-heritage",
    name: "The BookMesh Heritage",
    description: "A restored 1920s mansion beside the Meenakshi temple, with courtyard dining.",
    address: "4 Temple Street",
    city: "Madurai",
    state: "Tamil Nadu",
    starRating: 4,
    tagline: "Heritage",
    rating: 4.7,
    reviewCount: 218,
    amenities: ["Courtyard", "Ayurveda Spa", "WiFi", "Airport Shuttle"],
    roomTypes: [
      { code: "FAM", name: "Family Room", maxGuests: 5, bedType: "Two Queens", sizeSqFt: 540, basePrice: 180, weekendPrice: 220, amenities: ["Courtyard View", "Breakfast Included"], rooms: ["201", "202", "203"] },
      { code: "TWN", name: "Heritage Twin", maxGuests: 2, bedType: "Twin", sizeSqFt: 300, basePrice: 120, weekendPrice: 150, amenities: ["Antique Decor", "Breakfast Included"], rooms: ["204", "205", "206"] },
    ],
  },
  {
    slug: "skyline-business",
    name: "Roomify SkyLine Business",
    description: "Tower hotel in Bengaluru's tech corridor with meeting rooms and a rooftop pool.",
    address: "88 Outer Ring Road",
    city: "Bengaluru",
    state: "Karnataka",
    starRating: 5,
    tagline: "Business",
    rating: 4.8,
    reviewCount: 510,
    amenities: ["Executive Lounge", "Gym", "Conference Rooms", "WiFi", "Rooftop Bar"],
    roomTypes: [
      { code: "DLX", name: "Deluxe Room", maxGuests: 2, bedType: "King", sizeSqFt: 360, basePrice: 155, weekendPrice: 190, amenities: ["Work Desk", "High-Speed WiFi", "Gym Access"], rooms: ["301", "302", "303", "304", "305"] },
      { code: "EXS", name: "Executive Suite", maxGuests: 3, bedType: "King + Sofa", sizeSqFt: 700, basePrice: 260, weekendPrice: 320, amenities: ["Boardroom Access", "Lounge Access", "Rooftop Pool"], rooms: ["401", "402"] },
    ],
  },
] as const;

/** hotel/room number pairs that are under maintenance, to show they are not sellable. */
const MAINTENANCE_ROOMS = new Set(["grand-azure/103", "skyline-business/402"]);

const CUSTOMERS = [
  { firstName: "Aarav", lastName: "Sharma", email: "aarav.sharma@example.com", phone: "+91 98765 43210", city: "Mumbai", country: "India" },
  { firstName: "Priya", lastName: "Menon", email: "priya.menon@example.com", phone: "+91 97123 99887", city: "Kochi", country: "India" },
  { firstName: "Arjun", lastName: "Karthik", email: "arjun.karthik@example.com", phone: "+91 98234 56789", city: "Coimbatore", country: "India" },
  { firstName: "David", lastName: "Miller", email: "david.miller@example.com", phone: "+1 415 555 0142", city: "San Francisco", country: "United States" },
  { firstName: "Meera", lastName: "Nair", email: "meera.nair@example.com", phone: "+91 99001 11223", city: "Thiruvananthapuram", country: "India" },
];

/** Nights priced above the room type's usual rate, as offsets from today. */
const PEAK_NIGHTS = { from: 5, to: 9, multiplier: 1.5, note: "New Year peak" };

interface SampleBooking {
  reference: string;
  customer: number;
  hotel: string;
  /** Room numbers. More than one makes a group booking. */
  rooms: string[];
  from: number;
  to: number;
  adults: number;
  children: number;
  status: BookingStatus;
  payment?: { method: PaymentMethod; status: PaymentStatus };
}

/** Days are offsets from today. */
const BOOKINGS: SampleBooking[] = [
  { reference: "RMF-7134-CH", customer: 0, hotel: "grand-azure", rooms: ["101"], from: -10, to: -8, adults: 2, children: 0, status: "CHECKED_OUT", payment: { method: "CARD", status: "CAPTURED" } },
  { reference: "RMF-8841-AZ", customer: 1, hotel: "grand-azure", rooms: ["201"], from: -1, to: 2, adults: 2, children: 0, status: "CHECKED_IN", payment: { method: "UPI", status: "CAPTURED" } },
  { reference: "RMF-8842-SK", customer: 2, hotel: "skyline-business", rooms: ["301"], from: 0, to: 3, adults: 1, children: 0, status: "CONFIRMED", payment: { method: "CARD", status: "CAPTURED" } },
  { reference: "RMF-8843-HR", customer: 3, hotel: "bookmesh-heritage", rooms: ["201", "202"], from: 2, to: 5, adults: 4, children: 3, status: "CONFIRMED", payment: { method: "BANK_TRANSFER", status: "AUTHORIZED" } },
  { reference: "RMF-8844-AZ", customer: 4, hotel: "grand-azure", rooms: ["302"], from: 6, to: 8, adults: 2, children: 0, status: "PENDING", payment: { method: "PAY_AT_HOTEL", status: "PENDING" } },
  { reference: "RMF-8840-AZ", customer: 0, hotel: "grand-azure", rooms: ["102"], from: 1, to: 3, adults: 2, children: 0, status: "CANCELLED", payment: { method: "CARD", status: "REFUNDED" } },
  { reference: "RMF-8845-SK", customer: 1, hotel: "skyline-business", rooms: ["401"], from: 12, to: 14, adults: 2, children: 0, status: "CONFIRMED", payment: { method: "CARD", status: "CAPTURED" } },
];

const TAX_RATE = 0.12;

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

/** Friday and Saturday nights. */
function isWeekendNight(date: Date): boolean {
  const day = date.getUTCDay();
  return day === 5 || day === 6;
}

function money(value: number): number {
  return Math.round(value * 100) / 100;
}

async function seed(): Promise<void> {
  if (env.NODE_ENV === "production") {
    throw new Error("Sample data must not be added to a production database.");
  }
  if ((await prisma.hotel.count()) > 0) {
    for (const { slug, tagline, rating, reviewCount, amenities } of HOTELS) {
      await prisma.hotel.updateMany({ where: { slug }, data: { tagline, rating, reviewCount, amenities: [...amenities] } });
    }
    console.log("The database already has hotels, so only their details were refreshed.");
    return;
  }

  const today = todayIn(env.APP_TIMEZONE);

  await prisma.$transaction(async (tx) => {
    // People -------------------------------------------------------------
    const usersByEmail = new Map<string, { id: string }>();
    for (const user of USERS) {
      const { password, ...data } = user;
      const created = await tx.user.create({ data: { ...data, passwordHash: hashPassword(password) } });
      usersByEmail.set(user.email, created);
    }

    const customers = [];
    for (const customer of CUSTOMERS) {
      customers.push(await tx.customer.create({ data: { ...customer, userId: usersByEmail.get(customer.email)?.id } }));
    }

    // Properties -----------------------------------------------------------
    interface SeededRoomType {
      id: string;
      hotelId: string;
      basePrice: number;
      weekendPrice: number;
      roomIds: string[];
      blockedRoomCount: number;
    }
    const hotelsBySlug = new Map<string, { id: string; name: string }>();
    const roomTypes: SeededRoomType[] = [];
    const roomsByKey = new Map<string, { id: string; roomType: SeededRoomType }>();
    const peakPricing: { roomTypeId: string; hotelId: string; price: number }[] = [];

    for (const { roomTypes: types, amenities: facilities, ...hotelData } of HOTELS) {
      const hotel = await tx.hotel.create({
        data: { ...hotelData, amenities: [...facilities], country: "India", currency: "USD", timezone: "Asia/Kolkata", email: `stay@${hotelData.slug}.example.com` },
      });
      hotelsBySlug.set(hotel.slug, hotel);

      for (const { rooms, amenities, ...typeData } of types) {
        const roomType = await tx.roomType.create({ data: { ...typeData, amenities: [...amenities], hotelId: hotel.id } });
        const seeded: SeededRoomType = { id: roomType.id, hotelId: hotel.id, basePrice: typeData.basePrice, weekendPrice: typeData.weekendPrice, roomIds: [], blockedRoomCount: 0 };
        roomTypes.push(seeded);
        peakPricing.push({ roomTypeId: roomType.id, hotelId: hotel.id, price: money(typeData.basePrice * PEAK_NIGHTS.multiplier) });

        for (const roomNumber of rooms) {
          const key = `${hotel.slug}/${roomNumber}`;
          const status: RoomStatus = MAINTENANCE_ROOMS.has(key) ? "MAINTENANCE" : "ACTIVE";
          const room = await tx.room.create({
            data: { hotelId: hotel.id, roomTypeId: roomType.id, roomNumber, floor: Number(roomNumber[0]), status },
          });
          seeded.roomIds.push(room.id);
          if (status !== "ACTIVE") seeded.blockedRoomCount += 1;
          roomsByKey.set(key, { id: room.id, roomType: seeded });
        }
      }
    }

    // Pricing overrides ------------------------------------------------------
    const peakByRoomType = new Map<string, Map<number, number>>();
    for (const { roomTypeId, hotelId, price } of peakPricing) {
      const nights = new Map<number, number>();
      for (let offset = PEAK_NIGHTS.from; offset < PEAK_NIGHTS.to; offset++) {
        await tx.dailyPricing.create({
          data: { hotelId, roomTypeId, date: addDays(today, offset), price, reason: "EVENT", note: PEAK_NIGHTS.note },
        });
        nights.set(offset, price);
      }
      peakByRoomType.set(roomTypeId, nights);
    }

    const rateFor = (roomType: SeededRoomType, offset: number): number => {
      const override = peakByRoomType.get(roomType.id)?.get(offset);
      if (override !== undefined) return override;
      return isWeekendNight(addDays(today, offset)) ? roomType.weekendPrice : roomType.basePrice;
    };

    // Bookings -----------------------------------------------------------------
    // Nights each room is held, for the inventory rollup below: roomTypeId -> offset -> count.
    const bookedNights = new Map<string, Map<number, number>>();

    for (const [index, sample] of BOOKINGS.entries()) {
      const customer = customers[sample.customer];
      const hotel = hotelsBySlug.get(sample.hotel);
      if (!customer || !hotel) throw new Error(`Sample booking ${sample.reference} points at missing data.`);

      const checkInDate = addDays(today, sample.from);
      const checkOutDate = addDays(today, sample.to);
      const nights = sample.to - sample.from;
      const guests = sample.adults + sample.children;
      const holdsRooms = sample.status !== "CANCELLED" && sample.status !== "NO_SHOW";

      const lines = sample.rooms.map((roomNumber) => {
        const room = roomsByKey.get(`${sample.hotel}/${roomNumber}`);
        if (!room) throw new Error(`Sample booking ${sample.reference} uses unknown room ${roomNumber}.`);
        let lineTotal = 0;
        for (let offset = sample.from; offset < sample.to; offset++) lineTotal += rateFor(room.roomType, offset);
        return { room, lineTotal: money(lineTotal), nightlyRate: money(lineTotal / nights) };
      });
      const subtotal = money(lines.reduce((sum, line) => sum + line.lineTotal, 0));
      const taxAmount = money(subtotal * TAX_RATE);
      const totalAmount = money(subtotal + taxAmount);
      const createdAt = new Date(Date.now() - (BOOKINGS.length - index) * 6 * 60 * 60 * 1000);

      const booking = await tx.booking.create({
        data: {
          reference: sample.reference,
          customerId: customer.id,
          hotelId: hotel.id,
          checkInDate,
          checkOutDate,
          guestCount: guests,
          adultCount: sample.adults,
          childCount: sample.children,
          guestName: `${customer.firstName} ${customer.lastName}`,
          guestEmail: customer.email,
          // Created as PENDING and updated below, so the release trigger fires for cancelled samples.
          status: "PENDING",
          subtotal,
          taxAmount,
          totalAmount,
          currency: "USD",
          idempotencyKey: `seed_${sample.reference.toLowerCase().replaceAll("-", "_")}`,
          createdAt,
          rooms: {
            create: lines.map((line, lineIndex) => ({
              roomId: line.room.id,
              roomTypeId: line.room.roomType.id,
              checkInDate,
              checkOutDate,
              guestCount: Math.max(1, Math.ceil(guests / lines.length) - (lineIndex === lines.length - 1 && guests % lines.length ? 1 : 0)),
              nightlyRate: line.nightlyRate,
              nights,
              lineTotal: line.lineTotal,
            })),
          },
        },
      });

      if (sample.status !== "PENDING") {
        await tx.booking.update({
          where: { id: booking.id },
          data: {
            status: sample.status,
            cancelledAt: sample.status === "CANCELLED" ? createdAt : null,
            cancellationReason: sample.status === "CANCELLED" ? "Change of plans" : null,
          },
        });
      }

      if (sample.payment) {
        const paid = sample.payment.status === "CAPTURED" || sample.payment.status === "REFUNDED";
        await tx.payment.create({
          data: {
            bookingId: booking.id,
            customerId: customer.id,
            amount: totalAmount,
            currency: "USD",
            method: sample.payment.method,
            status: sample.payment.status,
            provider: sample.payment.method === "CARD" || sample.payment.method === "UPI" ? "razorpay" : null,
            providerReference: sample.payment.method === "CARD" || sample.payment.method === "UPI" ? `pay_seed_${index + 1}` : null,
            idempotencyKey: `seed_pay_${index + 1}`,
            paidAt: paid ? createdAt : null,
            refundedAt: sample.payment.status === "REFUNDED" ? new Date(createdAt.getTime() + 60 * 60 * 1000) : null,
            createdAt,
          },
        });
      }

      if (holdsRooms) {
        for (const line of lines) {
          const nightsHeld = bookedNights.get(line.room.roomType.id) ?? new Map<number, number>();
          for (let offset = sample.from; offset < sample.to; offset++) nightsHeld.set(offset, (nightsHeld.get(offset) ?? 0) + 1);
          bookedNights.set(line.room.roomType.id, nightsHeld);
        }
      }
    }

    // Inventory rollup, one row per room type per night -------------------------
    let inventoryRows = 0;
    for (const roomType of roomTypes) {
      for (let offset = 0; offset < INVENTORY_DAYS; offset++) {
        await tx.inventory.create({
          data: {
            hotelId: roomType.hotelId,
            roomTypeId: roomType.id,
            date: addDays(today, offset),
            totalRooms: roomType.roomIds.length,
            bookedRooms: bookedNights.get(roomType.id)?.get(offset) ?? 0,
            blockedRooms: roomType.blockedRoomCount,
          },
        });
        inventoryRows += 1;
      }
    }

    // Audit trail ------------------------------------------------------------------
    const admin = usersByEmail.get(USERS[0].email);
    for (const hotel of hotelsBySlug.values()) {
      await tx.auditLog.create({
        data: { userId: admin?.id, action: "CREATE", entityType: "hotels", entityId: hotel.id, after: { name: hotel.name }, ipAddress: "127.0.0.1", userAgent: "seed" },
      });
    }

    console.log(
      `Added ${USERS.length} users, ${hotelsBySlug.size} hotels, ${roomTypes.length} room types, ${roomsByKey.size} rooms, ` +
        `${customers.length} customers, ${BOOKINGS.length} bookings, ${peakPricing.length * (PEAK_NIGHTS.to - PEAK_NIGHTS.from)} price overrides and ${inventoryRows} inventory rows.`,
    );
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
