import type { Request, Response } from "express";
import { z } from "zod";
import { sessionOf } from "../middleware/authenticate.js";
import { uploadedFiles } from "../middleware/upload.js";
import { MAX_IMAGES_PER_HOTEL } from "../config/uploads.js";
import * as adminService from "../services/admin.service.js";
import * as conflictsService from "../services/conflicts.service.js";
import { ApiError } from "../utils/api-error.js";
import { addDays, nightsBetween, parseDateOnly, todayIn } from "../utils/dates.js";
import { pagingQuery } from "../utils/paging.js";
import { env } from "../config/env.js";

const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "must be YYYY-MM-DD");
const optionalDate = dateString.optional().or(z.literal("").transform(() => undefined));
const optionalText = z.string().trim().max(100).optional().or(z.literal("").transform(() => undefined));
const optionalUuid = z.string().uuid().optional().or(z.literal("").transform(() => undefined));
const optionalMoney = z.coerce.number().min(0).max(1_000_000).optional().or(z.literal("").transform(() => undefined));
const money = z.coerce.number().min(0).max(1_000_000);
const roomStatus = z.enum(["ACTIVE", "MAINTENANCE", "OUT_OF_SERVICE"]);
const bookingStatus = z.enum(["PENDING", "CONFIRMED", "CHECKED_IN", "CHECKED_OUT", "CANCELLED", "NO_SHOW"]);

function dateOrThrow(value: string | undefined, label: string): Date | undefined {
  if (!value) return undefined;
  const date = parseDateOnly(value);
  if (!date) throw new ApiError(400, "INVALID_DATES", `${label} must be a real date`);
  return date;
}

// Dashboard
export async function stats(req: Request, res: Response): Promise<void> {
  const currentYear = todayIn(env.APP_TIMEZONE).getUTCFullYear();
  const { year, month } = z
    .object({ year: z.coerce.number().int().min(2000).max(2100).default(currentYear), month: z.coerce.number().int().min(1).max(12).optional().or(z.literal("").transform(() => undefined)) })
    .parse(req.query);
  res.json({ data: await adminService.getStats(year, month ?? null) });
}

// Hotels
export async function hotels(req: Request, res: Response): Promise<void> {
  const { q, city, status, ...paging } = pagingQuery.extend({ q: optionalText, city: optionalText, status: z.enum(["active", "inactive"]).optional().or(z.literal("").transform(() => undefined)) }).parse(req.query);
  res.json(await adminService.listHotels({ q, city, status }, paging));
}

/** Multipart fields arrive as strings, and an empty one means "not given". */
const blank = z.literal("").transform(() => undefined);
const hotelBody = z.object({
  name: z.string().trim().min(2).max(150),
  address: z.string().trim().min(2).max(255),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().max(100).optional().or(blank),
  country: z.string().trim().min(2).max(100),
  starRating: z.coerce.number().int().min(1).max(5),
  currency: z.string().trim().length(3),
  tagline: z.string().trim().max(60).optional().or(blank),
  description: z.string().trim().max(2000).optional().or(blank),
  startingRate: money.optional().or(blank),
});

/** The gallery after saving, as JSON in the `gallery` field: existing image ids and upload indices in order. */
const galleryField = z
  .string()
  .max(10_000)
  .optional()
  .or(blank)
  .transform((raw, ctx) => {
    if (raw === undefined) return undefined;
    try {
      return JSON.parse(raw) as unknown;
    } catch {
      ctx.addIssue({ code: "custom", message: "must be JSON" });
      return z.NEVER;
    }
  })
  .pipe(
    z
      .array(
        z.object({
          id: z.string().uuid().optional(),
          upload: z.number().int().min(0).max(MAX_IMAGES_PER_HOTEL - 1).optional(),
          isPrimary: z.boolean().optional(),
          altText: z.string().trim().max(200).optional(),
        }),
      )
      .max(MAX_IMAGES_PER_HOTEL)
      .optional(),
  );

export async function createHotel(req: Request, res: Response): Promise<void> {
  const { gallery, ...input } = hotelBody.extend({ gallery: galleryField }).parse(req.body);
  res.status(201).json({ data: await adminService.createHotel(sessionOf(req).sub, input, uploadedFiles(req), gallery) });
}

export async function updateHotel(req: Request, res: Response): Promise<void> {
  const { id } = z.object({ id: z.string().uuid() }).parse(req.params);
  const { gallery, ...input } = hotelBody.partial().extend({ gallery: galleryField }).parse(req.body);
  res.json({ data: await adminService.updateHotel(sessionOf(req).sub, id, input, uploadedFiles(req), gallery) });
}

export async function setHotelActive(req: Request, res: Response): Promise<void> {
  const { id } = z.object({ id: z.string().uuid() }).parse(req.params);
  const { isActive } = z.object({ isActive: z.boolean() }).parse(req.body);
  res.json({ data: await adminService.setHotelActive(sessionOf(req).sub, id, isActive) });
}

export async function cities(_req: Request, res: Response): Promise<void> {
  res.json({ data: await adminService.listCities() });
}

export async function roomTypes(req: Request, res: Response): Promise<void> {
  const { hotelId } = z.object({ hotelId: optionalUuid }).parse(req.query);
  res.json({ data: await adminService.listRoomTypes(hotelId) });
}

// Rooms
export async function rooms(req: Request, res: Response): Promise<void> {
  const { hotelId, status, q, ...paging } = pagingQuery.extend({ hotelId: optionalUuid, status: roomStatus.optional().or(z.literal("").transform(() => undefined)), q: optionalText }).parse(req.query);
  res.json(await adminService.listRooms({ hotelId, status, q }, paging));
}

const createRoomsBody = z.object({
  hotelId: z.string().uuid(),
  roomTypeId: z.string().uuid(),
  roomNumbers: z.array(z.string().trim().min(1).max(20)).min(1).max(50),
  floor: z.coerce.number().int().min(-5).max(200).optional(),
  status: roomStatus.default("ACTIVE"),
  facilities: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
});

export async function createRooms(req: Request, res: Response): Promise<void> {
  res.status(201).json({ data: await adminService.createRooms(sessionOf(req).sub, createRoomsBody.parse(req.body)) });
}

export async function facilities(_req: Request, res: Response): Promise<void> {
  res.json({ data: await adminService.listFacilities() });
}

// Bookings
export async function bookings(req: Request, res: Response): Promise<void> {
  const { q, hotelId, status, room, from, to, minAmount, maxAmount, ...paging } = pagingQuery
    .extend({ q: optionalText, hotelId: optionalUuid, status: bookingStatus.optional().or(z.literal("").transform(() => undefined)), room: optionalText, from: optionalDate, to: optionalDate, minAmount: optionalMoney, maxAmount: optionalMoney })
    .parse(req.query);
  res.json(await adminService.listBookings({ q, hotelId, status, room, from: dateOrThrow(from, "From"), to: dateOrThrow(to, "To"), minAmount, maxAmount }, paging));
}

// Customers
export async function customers(req: Request, res: Response): Promise<void> {
  const { q, ...paging } = pagingQuery.extend({ q: optionalText }).parse(req.query);
  res.json(await adminService.listCustomers(q, paging));
}

// Pricing
export async function pricing(req: Request, res: Response): Promise<void> {
  const { hotelId, minRate, maxRate, ...paging } = pagingQuery.extend({ hotelId: optionalUuid, minRate: optionalMoney, maxRate: optionalMoney }).parse(req.query);
  res.json(await adminService.listPricing({ hotelId, minRate, maxRate }, paging));
}

export async function updatePricing(req: Request, res: Response): Promise<void> {
  const { id } = z.object({ id: z.string().uuid() }).parse(req.params);
  const body = z.object({ basePrice: money, weekendPrice: money.nullable().optional(), peakRate: money.optional() }).parse(req.body);
  await adminService.updatePricing(sessionOf(req).sub, id, body);
  res.status(204).end();
}

// Inventory
export async function inventory(req: Request, res: Response): Promise<void> {
  const { from, to, hotelId, ...paging } = pagingQuery.extend({ from: optionalDate, to: optionalDate, hotelId: optionalUuid }).parse(req.query);
  const start = dateOrThrow(from, "Start date") ?? todayIn(env.APP_TIMEZONE);
  const end = dateOrThrow(to, "End date") ?? addDays(start, 6);
  if (end < start) throw new ApiError(400, "INVALID_DATES", "End date must not be before the start date");
  if (nightsBetween(start, end) + 1 > adminService.MAX_INVENTORY_DAYS) throw new ApiError(400, "INVALID_DATES", `Choose a range of at most ${adminService.MAX_INVENTORY_DAYS} days`);
  res.json(await adminService.getInventory(start, end, hotelId, paging));
}

// Double-booking log
export async function conflicts(req: Request, res: Response): Promise<void> {
  const { hotelId, room, from, to, status, stage, ...paging } = pagingQuery
    .extend({
      hotelId: optionalUuid,
      room: optionalText,
      from: optionalDate,
      to: optionalDate,
      status: z.enum(["PREVENTED", "RESOLVED"]).optional().or(z.literal("").transform(() => undefined)),
      stage: z.enum(["VALIDATION", "CONFIRMATION"]).optional().or(z.literal("").transform(() => undefined)),
    })
    .parse(req.query);
  res.json(await conflictsService.listConflicts({ hotelId, room, from: dateOrThrow(from, "From"), to: dateOrThrow(to, "To"), status, stage }, paging));
}
