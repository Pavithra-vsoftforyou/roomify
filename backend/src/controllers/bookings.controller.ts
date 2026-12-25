import type { Request, Response } from "express";
import { z } from "zod";
import { sessionOf } from "../middleware/authenticate.js";
import * as bookingsService from "../services/bookings.service.js";
import { partyQuery, stayFrom } from "./hotels.controller.js";

const createBody = partyQuery.extend({
  roomTypeId: z.string().uuid(),
  checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  guestName: z.string().trim().min(2, "is required").max(200),
  guestEmail: z.string().trim().toLowerCase().email("must be a valid email address").max(255),
  idempotencyKey: z.string().trim().min(8).max(64),
  specialRequests: z.string().trim().max(1000).optional(),
  roomIds: z.array(z.string().uuid()).max(5).optional(),
});

export async function create(req: Request, res: Response): Promise<void> {
  const { checkIn, checkOut, ...rest } = createBody.parse(req.body);
  const stay = stayFrom({ checkIn, checkOut });
  if (!stay) throw new Error("unreachable: both dates are required by the schema");
  const { booking, created } = await bookingsService.createBooking(sessionOf(req), { ...rest, stay });
  res.status(created ? 201 : 200).json({ data: booking });
}

export async function listMine(req: Request, res: Response): Promise<void> {
  res.json({ data: await bookingsService.listMyBookings(sessionOf(req)) });
}

export async function getMine(req: Request, res: Response): Promise<void> {
  const { reference } = z.object({ reference: z.string().min(1).max(20) }).parse(req.params);
  res.json({ data: await bookingsService.getMyBooking(sessionOf(req), reference) });
}

export async function cancel(req: Request, res: Response): Promise<void> {
  const { id } = z.object({ id: z.string().uuid() }).parse(req.params);
  res.json({ data: await bookingsService.cancelMyBooking(sessionOf(req), id) });
}
