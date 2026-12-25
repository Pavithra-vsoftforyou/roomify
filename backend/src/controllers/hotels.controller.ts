import type { Request, Response } from "express";
import { z } from "zod";
import type { Stay } from "../services/availability.service.js";
import * as hotelsService from "../services/hotels.service.js";
import { ApiError } from "../utils/api-error.js";
import { parseDateOnly } from "../utils/dates.js";

const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "must be YYYY-MM-DD");

export const partyQuery = z.object({
  adults: z.coerce.number().int().min(1).max(10).default(2),
  children: z.coerce.number().int().min(0).max(6).default(0),
  rooms: z.coerce.number().int().min(1).max(5).default(1),
});

const searchQuery = partyQuery.extend({
  q: z.string().trim().max(100).optional(),
  checkIn: dateString.optional(),
  checkOut: dateString.optional(),
});

/** Both dates or neither. Half a stay is an error, not a default. */
export function stayFrom(query: { checkIn?: string; checkOut?: string }): Stay | undefined {
  if (!query.checkIn && !query.checkOut) return undefined;
  const checkIn = query.checkIn ? parseDateOnly(query.checkIn) : null;
  const checkOut = query.checkOut ? parseDateOnly(query.checkOut) : null;
  if (!checkIn || !checkOut) throw new ApiError(400, "INVALID_DATES", "Both check-in and check-out are needed, as YYYY-MM-DD");
  if (checkOut <= checkIn) throw new ApiError(400, "INVALID_DATES", "Check-out must be after check-in");
  return { checkIn, checkOut };
}

export async function search(req: Request, res: Response): Promise<void> {
  const { q, adults, children, rooms, ...dates } = searchQuery.parse(req.query);
  res.json({ data: await hotelsService.searchHotels({ q, stay: stayFrom(dates), party: { adults, children, rooms } }) });
}

export async function suggest(req: Request, res: Response): Promise<void> {
  const { q } = z.object({ q: z.string().trim().max(100).default("") }).parse(req.query);
  res.json({ data: await hotelsService.suggest(q) });
}

export async function detail(req: Request, res: Response): Promise<void> {
  const { slug } = z.object({ slug: z.string().min(1).max(160) }).parse(req.params);
  const { adults, children, rooms, ...dates } = searchQuery.parse(req.query);
  res.json({ data: await hotelsService.getHotel(slug, stayFrom(dates), { adults, children, rooms }) });
}

const availabilityQuery = z.object({
  roomTypeId: z.string().uuid(),
  checkIn: dateString,
  checkOut: dateString,
  rooms: z.coerce.number().int().min(1).max(5).default(1),
  guestName: z.string().trim().max(200).optional(),
  guestEmail: z.string().trim().max(255).optional(),
  /** Comma-separated ids of the rooms the guest picked. */
  roomIds: z
    .string()
    .trim()
    .max(400)
    .optional()
    .transform((value) => (value ? value.split(",").map((id) => id.trim()).filter(Boolean) : []))
    .pipe(z.array(z.string().uuid()).max(5)),
});

export async function availability(req: Request, res: Response): Promise<void> {
  const { slug } = z.object({ slug: z.string().min(1).max(160) }).parse(req.params);
  const { roomTypeId, rooms, guestName, guestEmail, roomIds, ...dates } = availabilityQuery.parse(req.query);
  const stay = stayFrom(dates);
  if (!stay) throw new ApiError(400, "INVALID_DATES", "Check-in and check-out are needed");
  res.json({ data: await hotelsService.checkAvailability(slug, roomTypeId, stay, rooms, { name: guestName, email: guestEmail }, roomIds) });
}
