import { prisma } from "../config/database.js";
import { env } from "../config/env.js";
import { Prisma } from "../generated/prisma/client.js";
import type { BookingStatus, RoomStatus } from "../generated/prisma/enums.js";
import { ApiError } from "../utils/api-error.js";
import { applyGallery, defaultGallery, hotelImagesInclude, removeFiles, validateUploads, type GalleryEntry, type GalleryOutcome, type HotelImageRow } from "./hotel-images.service.js";
import { addDays, nightsBetween, toDateOnly, todayIn } from "../utils/dates.js";
import { pageMeta, skipOf, sortOf, type Paged, type Paging } from "../utils/paging.js";
import { ROOM_HOLDING_STATUSES } from "./availability.service.js";

/** Bookings that count as revenue. */
const REVENUE_STATUSES: BookingStatus[] = ["PENDING", "CONFIRMED", "CHECKED_IN", "CHECKED_OUT"];

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

export interface DashboardStats {
  year: number;
  /** 1 to 12, or null for the whole year. */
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
  /** The charts' points: one per month of the year, or one per day of the selected month. */
  series: ChartSeries;
  availableYears: number[];
}

export interface ChartPoint {
  /** "Jan" for a month, "1" to "31" for a day. */
  label: string;
  /** Full name for tooltips: "January 2026" or "12 Mar 2026". */
  title: string;
  bookings: number;
  revenue: number;
}

export interface ChartSeries {
  kind: "month" | "day";
  points: ChartPoint[];
}

const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

interface SeriesRow {
  bucket: number;
  bookings: number;
  revenue: string;
}

/**
 * Bookings and revenue per month of the year, or per day of a month, from the bookings table.
 * Buckets with nothing in them are filled with zeros so the axis is complete.
 */
async function chartSeries(year: number, month: number | null): Promise<ChartSeries> {
  const { start, end } = periodOf(year, month);
  const unit = month ? "day" : "month";
  const rows = await prisma.$queryRaw<SeriesRow[]>`
    SELECT EXTRACT(${Prisma.raw(unit)} FROM created_at AT TIME ZONE ${env.APP_TIMEZONE})::int AS bucket,
           COUNT(*)::int AS bookings,
           COALESCE(SUM(total_amount) FILTER (WHERE status::text = ANY(${REVENUE_STATUSES})), 0)::text AS revenue
    FROM bookings
    WHERE created_at >= ${start} AND created_at < ${end}
    GROUP BY 1 ORDER BY 1`;
  const byBucket = new Map(rows.map((row) => [row.bucket, row]));
  const count = month ? new Date(Date.UTC(year, month, 0)).getUTCDate() : 12;
  const points = Array.from({ length: count }, (_, index) => {
    const bucket = index + 1;
    const row = byBucket.get(bucket);
    return {
      label: month ? String(bucket) : MONTH_SHORT[index]!,
      title: month ? `${bucket} ${MONTH_SHORT[month - 1]} ${year}` : `${MONTH_LONG[index]} ${year}`,
      bookings: row?.bookings ?? 0,
      revenue: Number(row?.revenue ?? 0),
    };
  });
  return { kind: unit, points };
}

function periodOf(year: number, month: number | null): { start: Date; end: Date } {
  const start = new Date(Date.UTC(year, month ? month - 1 : 0, 1));
  const end = month ? new Date(Date.UTC(year, month, 1)) : new Date(Date.UTC(year + 1, 0, 1));
  return { start, end };
}

export async function getStats(year: number, month: number | null): Promise<DashboardStats> {
  const { start, end } = periodOf(year, month);
  const today = todayIn(env.APP_TIMEZONE);
  const inPeriod = { createdAt: { gte: start, lt: end } };

  const [totalHotels, totalRooms, availableRoomsToday, totalBookings, revenueGroups, yearRows, series] = await Promise.all([
    prisma.hotel.count({ where: { isActive: true, createdAt: { lt: end } } }),
    prisma.room.count({ where: { createdAt: { lt: end } } }),
    prisma.room.count({
      where: {
        status: "ACTIVE",
        bookingRooms: { none: { releasedAt: null, booking: { status: { in: ROOM_HOLDING_STATUSES } }, checkInDate: { lte: today }, checkOutDate: { gt: today } } },
      },
    }),
    prisma.booking.count({ where: inPeriod }),
    prisma.booking.groupBy({ by: ["currency"], where: { ...inPeriod, status: { in: REVENUE_STATUSES } }, _sum: { totalAmount: true } }),
    prisma.$queryRaw<{ year: number }[]>`SELECT DISTINCT EXTRACT(YEAR FROM created_at AT TIME ZONE ${env.APP_TIMEZONE})::int AS year FROM bookings ORDER BY year`,
    chartSeries(year, month),
  ]);

  const revenueByCurrency = revenueGroups
    .map((group) => ({ currency: group.currency, amount: Number(group._sum.totalAmount ?? 0) }))
    .sort((a, b) => b.amount - a.amount);
  const currency = revenueByCurrency[0]?.currency ?? (await prisma.hotel.findFirst({ select: { currency: true } }))?.currency ?? "USD";
  const currentYear = today.getUTCFullYear();
  const availableYears = Array.from(new Set([...yearRows.map((row) => row.year), currentYear, year])).sort((a, b) => b - a);

  return {
    year,
    month,
    periodStart: toDateOnly(start),
    periodEnd: toDateOnly(addDays(end, -1)),
    totalHotels,
    totalRooms,
    availableRoomsToday,
    totalBookings,
    totalRevenue: revenueByCurrency.find((item) => item.currency === currency)?.amount ?? 0,
    currency,
    revenueByCurrency,
    series,
    availableYears,
  };
}

// ---------------------------------------------------------------------------
// Hotels
// ---------------------------------------------------------------------------

export interface AdminHotel {
  id: string;
  images: HotelImageRow[];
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

export interface HotelFilters {
  q?: string;
  city?: string;
  status?: "active" | "inactive";
}

const HOTEL_SORTS = ["name", "city", "starRating", "rating", "roomCount", "createdAt"] as const;

const hotelSelect = {
  id: true, slug: true, name: true, address: true, city: true, state: true, country: true, starRating: true, rating: true,
  currency: true, tagline: true, isActive: true, createdAt: true,
  images: hotelImagesInclude,
  _count: { select: { rooms: true } },
  roomTypes: { where: { isActive: true }, select: { basePrice: true }, orderBy: { basePrice: "asc" }, take: 1 },
} satisfies Prisma.HotelSelect;

function toAdminHotel(hotel: Prisma.HotelGetPayload<{ select: typeof hotelSelect }>): AdminHotel {
  const { _count, roomTypes, ...rest } = hotel;
  return { ...rest, rating: Number(rest.rating), roomCount: _count.rooms, fromPrice: roomTypes[0] ? Number(roomTypes[0].basePrice) : null, createdAt: rest.createdAt.toISOString() };
}

export async function listHotels(filters: HotelFilters, paging: Paging): Promise<Paged<AdminHotel>> {
  const where: Prisma.HotelWhereInput = {
    ...(filters.q && { OR: [{ name: { contains: filters.q, mode: "insensitive" } }, { city: { contains: filters.q, mode: "insensitive" } }] }),
    ...(filters.city && { city: { equals: filters.city, mode: "insensitive" } }),
    ...(filters.status && { isActive: filters.status === "active" }),
  };
  const { sort, dir } = sortOf(paging, HOTEL_SORTS, "name");
  const orderBy: Prisma.HotelOrderByWithRelationInput = sort === "roomCount" ? { rooms: { _count: dir } } : { [sort]: dir };
  const [total, rows] = await prisma.$transaction([
    prisma.hotel.count({ where }),
    prisma.hotel.findMany({ where, orderBy: [orderBy, { id: "asc" }], skip: skipOf(paging), take: paging.pageSize, select: hotelSelect }),
  ]);
  return { rows: rows.map(toAdminHotel), meta: pageMeta(paging, total, sort, dir) };
}

export interface HotelInput {
  name: string;
  address: string;
  city: string;
  state?: string;
  country: string;
  starRating: number;
  currency: string;
  tagline?: string;
  description?: string;
  /** For a new hotel: its first room type, so it can be priced and sold at once. */
  startingRate?: number;
}

function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 150) || "hotel";
}

/** Cities are matched case-insensitively, so "chennai" joins the existing "Chennai" instead of making a second one. */
async function canonicalCity(city: string): Promise<string> {
  const existing = await prisma.hotel.findFirst({ where: { city: { equals: city.trim(), mode: "insensitive" } }, select: { city: true } });
  return existing?.city ?? city.trim();
}

/** Runs `work` in a transaction that may write upload files; files it wrote are removed if it fails. */
async function withGalleryFiles<T>(work: (tx: Prisma.TransactionClient, track: (outcome: GalleryOutcome) => void) => Promise<T>): Promise<T> {
  let outcome: GalleryOutcome = { removedUrls: [], writtenUrls: [] };
  try {
    const result = await prisma.$transaction((tx) => work(tx, (value) => (outcome = value)));
    await removeFiles(outcome.removedUrls);
    return result;
  } catch (error) {
    await removeFiles(outcome.writtenUrls);
    throw error;
  }
}

export async function createHotel(actorId: string, input: HotelInput, files: Express.Multer.File[] = [], gallery?: GalleryEntry[]): Promise<AdminHotel> {
  validateUploads(files);
  const base = slugify(input.name);
  const taken = await prisma.hotel.findMany({ where: { slug: { startsWith: base } }, select: { slug: true } });
  let slug = base;
  for (let n = 2; taken.some((row) => row.slug === slug); n++) slug = `${base}-${n}`;
  const city = await canonicalCity(input.city);

  const hotel = await withGalleryFiles(async (tx, track) => {
    const created = await tx.hotel.create({
      data: {
        name: input.name, slug, address: input.address, city, state: input.state || null, country: input.country,
        starRating: input.starRating, currency: input.currency.toUpperCase(), tagline: input.tagline || null, description: input.description || null,
        ...(input.startingRate !== undefined && {
          roomTypes: { create: { name: "Standard Room", code: "STD", maxGuests: 2, basePrice: input.startingRate, amenities: ["WiFi"] } },
        }),
      },
      select: { id: true, name: true, slug: true },
    });
    if (files.length > 0 || gallery) track(await applyGallery(tx, created.id, gallery ?? defaultGallery([], files.length), files));
    await tx.auditLog.create({ data: { userId: actorId, action: "CREATE", entityType: "hotels", entityId: created.id, after: { name: created.name, slug: created.slug, images: files.length } } });
    return tx.hotel.findUniqueOrThrow({ where: { id: created.id }, select: hotelSelect });
  });
  return toAdminHotel(hotel);
}

export async function updateHotel(actorId: string, id: string, input: Partial<HotelInput>, files: Express.Multer.File[] = [], gallery?: GalleryEntry[]): Promise<AdminHotel> {
  validateUploads(files);
  const before = await prisma.hotel.findUnique({ where: { id }, select: { id: true, name: true, city: true, images: { select: { id: true }, orderBy: { sortOrder: "asc" } } } });
  if (!before) throw new ApiError(404, "NOT_FOUND", "No such hotel");
  const city = input.city ? await canonicalCity(input.city) : undefined;
  const hotel = await withGalleryFiles(async (tx, track) => {
    await tx.hotel.update({
      where: { id },
      data: {
        ...(input.name !== undefined && { name: input.name }),
        ...(input.address !== undefined && { address: input.address }),
        ...(city !== undefined && { city }),
        ...(input.state !== undefined && { state: input.state || null }),
        ...(input.country !== undefined && { country: input.country }),
        ...(input.starRating !== undefined && { starRating: input.starRating }),
        ...(input.currency !== undefined && { currency: input.currency.toUpperCase() }),
        ...(input.tagline !== undefined && { tagline: input.tagline || null }),
        ...(input.description !== undefined && { description: input.description || null }),
      },
      select: { id: true },
    });
    if (files.length > 0 || gallery) {
      track(await applyGallery(tx, id, gallery ?? defaultGallery(before.images.map((image) => image.id), files.length), files));
    }
    const updated = await tx.hotel.findUniqueOrThrow({ where: { id }, select: hotelSelect });
    await tx.auditLog.create({
      data: { userId: actorId, action: "UPDATE", entityType: "hotels", entityId: id, before: { name: before.name, city: before.city, images: before.images.length }, after: { name: updated.name, city: updated.city, images: updated.images.length } },
    });
    return updated;
  });
  return toAdminHotel(hotel);
}

/** Hotels are never deleted, since bookings refer to them. Deactivating hides them from guests. */
export async function setHotelActive(actorId: string, id: string, isActive: boolean): Promise<AdminHotel> {
  const hotel = await prisma.hotel.findUnique({ where: { id }, select: { id: true } });
  if (!hotel) throw new ApiError(404, "NOT_FOUND", "No such hotel");
  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.hotel.update({ where: { id }, data: { isActive }, select: hotelSelect });
    await tx.auditLog.create({ data: { userId: actorId, action: "STATUS_CHANGE", entityType: "hotels", entityId: id, after: { isActive } } });
    return row;
  });
  return toAdminHotel(updated);
}

export interface CityOption {
  name: string;
  country: string;
  hotels: number;
}

/** Every city a hotel is in, with how many. Feeds the searchable city dropdowns. */
export async function listCities(): Promise<CityOption[]> {
  const groups = await prisma.hotel.groupBy({ by: ["city", "country"], _count: { _all: true }, orderBy: { city: "asc" } });
  return groups.map((group) => ({ name: group.city, country: group.country, hotels: group._count._all }));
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

export async function listRoomTypes(hotelId?: string): Promise<RoomTypeOption[]> {
  const rows = await prisma.roomType.findMany({
    where: { isActive: true, ...(hotelId && { hotelId }) },
    orderBy: [{ hotel: { name: "asc" } }, { name: "asc" }],
    select: { id: true, hotelId: true, name: true, code: true, maxGuests: true, sizeSqFt: true, basePrice: true, amenities: true },
  });
  return rows.map((row) => ({ ...row, basePrice: Number(row.basePrice) }));
}

// ---------------------------------------------------------------------------
// Rooms
// ---------------------------------------------------------------------------

export interface AdminRoom {
  id: string;
  roomNumber: string;
  floor: number | null;
  status: RoomStatus;
  /** Room-specific facilities first, then the type's amenities. */
  facilities: string[];
  occupiedToday: boolean;
  hotel: { id: string; name: string; currency: string };
  roomType: { id: string; name: string; code: string; maxGuests: number; sizeSqFt: number | null; basePrice: number };
  createdAt: string;
}

export interface RoomFilters {
  hotelId?: string;
  status?: RoomStatus;
  q?: string;
}

const ROOM_SORTS = ["roomNumber", "hotel", "roomType", "status", "capacity", "rate", "createdAt"] as const;

export async function listRooms(filters: RoomFilters, paging: Paging): Promise<Paged<AdminRoom>> {
  const today = todayIn(env.APP_TIMEZONE);
  const where: Prisma.RoomWhereInput = {
    ...(filters.hotelId && { hotelId: filters.hotelId }),
    ...(filters.status && { status: filters.status }),
    ...(filters.q && { OR: [{ roomNumber: { contains: filters.q, mode: "insensitive" } }, { roomType: { name: { contains: filters.q, mode: "insensitive" } } }] }),
  };
  const { sort, dir } = sortOf(paging, ROOM_SORTS, "roomNumber");
  const orderBy: Prisma.RoomOrderByWithRelationInput =
    sort === "hotel" ? { hotel: { name: dir } }
    : sort === "roomType" ? { roomType: { name: dir } }
    : sort === "capacity" ? { roomType: { maxGuests: dir } }
    : sort === "rate" ? { roomType: { basePrice: dir } }
    : { [sort]: dir };
  const [total, rows] = await prisma.$transaction([
    prisma.room.count({ where }),
    prisma.room.findMany({
      where,
      orderBy: [orderBy, { hotel: { name: "asc" } }, { roomNumber: "asc" }],
      skip: skipOf(paging),
      take: paging.pageSize,
      select: {
        id: true, roomNumber: true, floor: true, status: true, facilities: true, createdAt: true,
        hotel: { select: { id: true, name: true, currency: true } },
        roomType: { select: { id: true, name: true, code: true, maxGuests: true, sizeSqFt: true, basePrice: true, amenities: true } },
        bookingRooms: { where: { releasedAt: null, booking: { status: { in: ROOM_HOLDING_STATUSES } }, checkInDate: { lte: today }, checkOutDate: { gt: today } }, select: { id: true }, take: 1 },
      },
    }),
  ]);
  return {
    rows: rows.map((row) => ({
      id: row.id,
      roomNumber: row.roomNumber,
      floor: row.floor,
      status: row.status,
      facilities: Array.from(new Set([...row.facilities, ...row.roomType.amenities])),
      occupiedToday: row.bookingRooms.length > 0,
      hotel: row.hotel,
      roomType: { ...row.roomType, basePrice: Number(row.roomType.basePrice), amenities: undefined } as AdminRoom["roomType"],
      createdAt: row.createdAt.toISOString(),
    })),
    meta: pageMeta(paging, total, sort, dir),
  };
}

export interface CreateRoomsInput {
  hotelId: string;
  roomTypeId: string;
  roomNumbers: string[];
  floor?: number;
  status: RoomStatus;
  facilities: string[];
}

/** Adds several physical rooms of one type in one transaction. Any clashing number fails the whole batch. */
export async function createRooms(actorId: string, input: CreateRoomsInput): Promise<{ created: number; roomNumbers: string[] }> {
  const roomType = await prisma.roomType.findFirst({ where: { id: input.roomTypeId, hotelId: input.hotelId, isActive: true }, select: { id: true, name: true } });
  if (!roomType) throw new ApiError(400, "INVALID_REQUEST", "That room type does not belong to the chosen hotel");
  const numbers = Array.from(new Set(input.roomNumbers.map((value) => value.trim()).filter(Boolean)));
  if (numbers.length === 0) throw new ApiError(400, "INVALID_REQUEST", "Enter at least one room number");

  const clashes = await prisma.room.findMany({ where: { hotelId: input.hotelId, roomNumber: { in: numbers } }, select: { roomNumber: true } });
  if (clashes.length > 0) {
    throw new ApiError(409, "ROOM_NUMBER_TAKEN", `Room ${clashes.map((row) => row.roomNumber).join(", ")} already exists at this hotel`);
  }
  const facilities = Array.from(new Set(input.facilities.map((value) => value.trim()).filter(Boolean)));
  const today = todayIn(env.APP_TIMEZONE);

  await prisma.$transaction(async (tx) => {
    await tx.room.createMany({
      data: numbers.map((roomNumber) => ({ hotelId: input.hotelId, roomTypeId: roomType.id, roomNumber, floor: input.floor ?? null, status: input.status, facilities })),
    });
    if (input.status === "ACTIVE") {
      // Tonight onwards, the type has more rooms to sell.
      await tx.inventory.updateMany({ where: { roomTypeId: roomType.id, date: { gte: today } }, data: { totalRooms: { increment: numbers.length } } });
    }
    await tx.auditLog.create({
      data: { userId: actorId, action: "CREATE", entityType: "rooms", after: { hotelId: input.hotelId, roomType: roomType.name, roomNumbers: numbers, status: input.status, facilities } },
    });
  });
  return { created: numbers.length, roomNumbers: numbers };
}

/** Every facility or amenity in use, for autocomplete. */
export async function listFacilities(): Promise<string[]> {
  const rows = await prisma.$queryRaw<{ name: string }[]>`
    SELECT DISTINCT name FROM (
      SELECT UNNEST(facilities) AS name FROM rooms
      UNION ALL
      SELECT UNNEST(amenities) AS name FROM room_types
    ) AS all_names WHERE name <> '' ORDER BY name`;
  return rows.map((row) => row.name);
}

// ---------------------------------------------------------------------------
// Bookings
// ---------------------------------------------------------------------------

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

export interface BookingFilters {
  q?: string;
  hotelId?: string;
  status?: BookingStatus;
  room?: string;
  from?: Date;
  to?: Date;
  minAmount?: number;
  maxAmount?: number;
}

const BOOKING_SORTS = ["createdAt", "reference", "checkInDate", "checkOutDate", "totalAmount", "status", "hotel", "customer"] as const;

export async function listBookings(filters: BookingFilters, paging: Paging): Promise<Paged<AdminBooking>> {
  const where: Prisma.BookingWhereInput = {
    ...(filters.q && {
      OR: [
        { reference: { contains: filters.q, mode: "insensitive" } },
        { guestName: { contains: filters.q, mode: "insensitive" } },
        { guestEmail: { contains: filters.q, mode: "insensitive" } },
        { customer: { OR: [{ firstName: { contains: filters.q, mode: "insensitive" } }, { lastName: { contains: filters.q, mode: "insensitive" } }, { email: { contains: filters.q, mode: "insensitive" } }] } },
      ],
    }),
    ...(filters.hotelId && { hotelId: filters.hotelId }),
    ...(filters.status && { status: filters.status }),
    ...(filters.room && { rooms: { some: { room: { roomNumber: { contains: filters.room, mode: "insensitive" } } } } }),
    ...(filters.from && { checkOutDate: { gt: filters.from } }),
    ...(filters.to && { checkInDate: { lt: filters.to } }),
    ...((filters.minAmount !== undefined || filters.maxAmount !== undefined) && {
      totalAmount: { ...(filters.minAmount !== undefined && { gte: filters.minAmount }), ...(filters.maxAmount !== undefined && { lte: filters.maxAmount }) },
    }),
  };
  const { sort, dir } = sortOf(paging, BOOKING_SORTS, "createdAt", "desc");
  const orderBy: Prisma.BookingOrderByWithRelationInput =
    sort === "hotel" ? { hotel: { name: dir } } : sort === "customer" ? { customer: { lastName: dir } } : { [sort]: dir };
  const [total, rows] = await prisma.$transaction([
    prisma.booking.count({ where }),
    prisma.booking.findMany({
      where,
      orderBy: [orderBy, { id: "desc" }],
      skip: skipOf(paging),
      take: paging.pageSize,
      select: {
        id: true, reference: true, status: true, guestName: true, guestEmail: true, checkInDate: true, checkOutDate: true,
        adultCount: true, childCount: true, totalAmount: true, currency: true, createdAt: true,
        customer: { select: { firstName: true, lastName: true, email: true } },
        hotel: { select: { id: true, name: true } },
        rooms: { orderBy: { createdAt: "asc" }, select: { room: { select: { roomNumber: true } }, roomType: { select: { name: true } } } },
      },
    }),
  ]);
  return {
    rows: rows.map((row) => ({
      id: row.id,
      reference: row.reference,
      status: row.status,
      customerName: row.guestName ?? `${row.customer.firstName} ${row.customer.lastName}`,
      customerEmail: row.guestEmail ?? row.customer.email,
      hotel: row.hotel,
      roomTypeName: row.rooms[0]?.roomType.name ?? null,
      roomNumbers: row.rooms.map((line) => line.room.roomNumber),
      checkInDate: toDateOnly(row.checkInDate),
      checkOutDate: toDateOnly(row.checkOutDate),
      nights: nightsBetween(row.checkInDate, row.checkOutDate),
      adults: row.adultCount,
      children: row.childCount,
      totalAmount: Number(row.totalAmount),
      currency: row.currency,
      createdAt: row.createdAt.toISOString(),
    })),
    meta: pageMeta(paging, total, sort, dir),
  };
}

// ---------------------------------------------------------------------------
// Customers
// ---------------------------------------------------------------------------

export interface AdminCustomer {
  id: string;
  name: string;
  /** The login's email when the guest has registered, else the contact email on the profile. */
  email: string;
  hasAccount: boolean;
  totalBookings: number;
  totalSpent: number;
  currency: string;
  joinedAt: string;
}

const CUSTOMER_SORTS = ["name", "email", "totalBookings", "totalSpent", "joinedAt"] as const;
const CUSTOMER_SORT_SQL: Record<(typeof CUSTOMER_SORTS)[number], string> = {
  name: "c.last_name, c.first_name",
  email: "email",
  totalBookings: "total_bookings",
  totalSpent: "total_spent_num",
  joinedAt: "c.created_at",
};

export async function listCustomers(q: string | undefined, paging: Paging): Promise<Paged<AdminCustomer>> {
  const { sort, dir } = sortOf(paging, CUSTOMER_SORTS, "name");
  const pattern = `%${q ?? ""}%`;
  const filter = Prisma.sql`(${q ?? ""} = '' OR c.first_name ILIKE ${pattern} OR c.last_name ILIKE ${pattern} OR c.email ILIKE ${pattern} OR u.email ILIKE ${pattern})`;
  const order = Prisma.raw(`${CUSTOMER_SORT_SQL[sort]} ${dir === "asc" ? "ASC" : "DESC"}`);

  const [countRows, rows] = await Promise.all([
    prisma.$queryRaw<{ total: number }[]>`SELECT COUNT(*)::int AS total FROM customers c LEFT JOIN users u ON u.id = c.user_id WHERE ${filter}`,
    prisma.$queryRaw<{ id: string; first_name: string; last_name: string; email: string; has_account: boolean; total_bookings: number; total_spent: string; currency: string | null; created_at: Date }[]>`
      SELECT c.id, c.first_name, c.last_name, COALESCE(u.email, c.email) AS email, (u.id IS NOT NULL) AS has_account, c.created_at,
             COUNT(b.id) FILTER (WHERE b.status::text = ANY(${REVENUE_STATUSES}))::int AS total_bookings,
             COALESCE(SUM(b.total_amount) FILTER (WHERE b.status::text = ANY(${REVENUE_STATUSES})), 0) AS total_spent_num,
             COALESCE(SUM(b.total_amount) FILTER (WHERE b.status::text = ANY(${REVENUE_STATUSES})), 0)::text AS total_spent,
             MAX(b.currency) AS currency
      FROM customers c
      LEFT JOIN users u ON u.id = c.user_id
      LEFT JOIN bookings b ON b.customer_id = c.id
      WHERE ${filter}
      GROUP BY c.id, u.id, u.email
      ORDER BY ${order}, c.id
      LIMIT ${paging.pageSize} OFFSET ${skipOf(paging)}`,
  ]);
  return {
    rows: rows.map((row) => ({
      id: row.id,
      name: `${row.first_name} ${row.last_name}`,
      email: row.email,
      hasAccount: row.has_account,
      totalBookings: row.total_bookings,
      totalSpent: Number(row.total_spent),
      currency: row.currency ?? "USD",
      joinedAt: row.created_at.toISOString(),
    })),
    meta: pageMeta(paging, countRows[0]?.total ?? 0, sort, dir),
  };
}

// ---------------------------------------------------------------------------
// Pricing
// ---------------------------------------------------------------------------

export interface PricingRow {
  roomTypeId: string;
  hotel: { id: string; name: string; currency: string };
  name: string;
  code: string;
  basePrice: number;
  weekendPrice: number | null;
  /** Highest override on an upcoming night, if any. */
  peakRate: number | null;
  peakNights: number;
}

export interface PricingFilters {
  hotelId?: string;
  minRate?: number;
  maxRate?: number;
}

const PRICING_SORTS = ["hotel", "name", "basePrice", "weekendPrice"] as const;

export async function listPricing(filters: PricingFilters, paging: Paging): Promise<Paged<PricingRow>> {
  const today = todayIn(env.APP_TIMEZONE);
  const where: Prisma.RoomTypeWhereInput = {
    isActive: true,
    ...(filters.hotelId && { hotelId: filters.hotelId }),
    ...((filters.minRate !== undefined || filters.maxRate !== undefined) && {
      basePrice: { ...(filters.minRate !== undefined && { gte: filters.minRate }), ...(filters.maxRate !== undefined && { lte: filters.maxRate }) },
    }),
  };
  const { sort, dir } = sortOf(paging, PRICING_SORTS, "hotel");
  const orderBy: Prisma.RoomTypeOrderByWithRelationInput = sort === "hotel" ? { hotel: { name: dir } } : { [sort]: dir };
  const [total, rows] = await prisma.$transaction([
    prisma.roomType.count({ where }),
    prisma.roomType.findMany({
      where,
      orderBy: [orderBy, { name: "asc" }],
      skip: skipOf(paging),
      take: paging.pageSize,
      select: { id: true, name: true, code: true, basePrice: true, weekendPrice: true, hotel: { select: { id: true, name: true, currency: true } } },
    }),
  ]);
  const peaks = await prisma.dailyPricing.groupBy({
    by: ["roomTypeId"],
    where: { roomTypeId: { in: rows.map((row) => row.id) }, date: { gte: today } },
    _max: { price: true },
    _count: { _all: true },
  });
  return {
    rows: rows.map((row) => {
      const peak = peaks.find((group) => group.roomTypeId === row.id);
      return {
        roomTypeId: row.id,
        hotel: row.hotel,
        name: row.name,
        code: row.code,
        basePrice: Number(row.basePrice),
        weekendPrice: row.weekendPrice === null ? null : Number(row.weekendPrice),
        peakRate: peak?._max.price ? Number(peak._max.price) : null,
        peakNights: peak?._count._all ?? 0,
      };
    }),
    meta: pageMeta(paging, total, sort, dir),
  };
}

export interface PricingUpdate {
  basePrice: number;
  weekendPrice?: number | null;
  /** Applied to every upcoming override night of the type. */
  peakRate?: number;
}

export async function updatePricing(actorId: string, roomTypeId: string, input: PricingUpdate): Promise<void> {
  const roomType = await prisma.roomType.findUnique({ where: { id: roomTypeId }, select: { id: true, name: true, basePrice: true, weekendPrice: true } });
  if (!roomType) throw new ApiError(404, "NOT_FOUND", "No such room type");
  const today = todayIn(env.APP_TIMEZONE);
  await prisma.$transaction(async (tx) => {
    await tx.roomType.update({ where: { id: roomTypeId }, data: { basePrice: input.basePrice, ...(input.weekendPrice !== undefined && { weekendPrice: input.weekendPrice }) } });
    if (input.peakRate !== undefined) {
      await tx.dailyPricing.updateMany({ where: { roomTypeId, date: { gte: today } }, data: { price: input.peakRate } });
    }
    await tx.auditLog.create({
      data: {
        userId: actorId, action: "UPDATE", entityType: "room_types", entityId: roomTypeId,
        before: { basePrice: Number(roomType.basePrice), weekendPrice: roomType.weekendPrice === null ? null : Number(roomType.weekendPrice) },
        after: { basePrice: input.basePrice, weekendPrice: input.weekendPrice ?? null, peakRate: input.peakRate ?? null },
      },
    });
  });
}

// ---------------------------------------------------------------------------
// Inventory
// ---------------------------------------------------------------------------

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

export const MAX_INVENTORY_DAYS = 31;

/** Live counts per room type per night, from rooms and the bookings holding them. */
export async function getInventory(from: Date, to: Date, hotelId: string | undefined, paging: Paging): Promise<InventoryResult> {
  const where: Prisma.RoomTypeWhereInput = { isActive: true, ...(hotelId && { hotelId }) };
  const { sort, dir } = sortOf(paging, ["hotel", "name"] as const, "hotel");
  const [total, roomTypes] = await prisma.$transaction([
    prisma.roomType.count({ where }),
    prisma.roomType.findMany({
      where,
      orderBy: [sort === "hotel" ? { hotel: { name: dir } } : { name: dir }, { name: "asc" }],
      skip: skipOf(paging),
      take: paging.pageSize,
      select: { id: true, name: true, code: true, hotel: { select: { name: true } } },
    }),
  ]);
  const ids = roomTypes.map((row) => row.id);
  const days = Array.from({ length: nightsBetween(from, to) + 1 }, (_, index) => toDateOnly(addDays(from, index)));
  const counts = ids.length === 0 ? [] : await prisma.$queryRaw<{ room_type_id: string; date: Date; total: number; booked: number; blocked: number }[]>`
    SELECT rt.id AS room_type_id, d::date AS date,
      (SELECT COUNT(*) FROM rooms r WHERE r.room_type_id = rt.id AND r.status = 'ACTIVE')::int AS total,
      (SELECT COUNT(DISTINCT br.room_id) FROM booking_rooms br JOIN bookings b ON b.id = br.booking_id
         WHERE br.room_type_id = rt.id AND br.released_at IS NULL AND b.status::text = ANY(${ROOM_HOLDING_STATUSES})
           AND br.check_in_date <= d::date AND br.check_out_date > d::date)::int AS booked,
      (SELECT COUNT(*) FROM rooms r WHERE r.room_type_id = rt.id AND r.status <> 'ACTIVE')::int AS blocked
    FROM room_types rt
    CROSS JOIN generate_series(${from}::date, ${to}::date, interval '1 day') AS d
    WHERE rt.id = ANY(${ids}::uuid[])`;

  return {
    days,
    rows: roomTypes.map((roomType) => ({
      roomTypeId: roomType.id,
      hotelName: roomType.hotel.name,
      roomTypeName: roomType.name,
      code: roomType.code,
      cells: days.map((date) => {
        const row = counts.find((item) => item.room_type_id === roomType.id && toDateOnly(item.date) === date);
        const total = row?.total ?? 0;
        const booked = row?.booked ?? 0;
        const blocked = row?.blocked ?? 0;
        return { date, total, booked, blocked, available: Math.max(0, total - booked) };
      }),
    })),
    meta: pageMeta(paging, total, sort, dir),
  };
}
