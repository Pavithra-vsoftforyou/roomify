import type { Request, Response } from "express";
import { z } from "zod";
import * as dashboardService from "../services/dashboard.service.js";

const recentBookingsQuery = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(8),
});

export async function getSummary(_req: Request, res: Response): Promise<void> {
  res.json({ data: await dashboardService.getSummary() });
}

export async function getRecentBookings(req: Request, res: Response): Promise<void> {
  const { limit } = recentBookingsQuery.parse(req.query);
  res.json({ data: await dashboardService.getRecentBookings(limit) });
}
