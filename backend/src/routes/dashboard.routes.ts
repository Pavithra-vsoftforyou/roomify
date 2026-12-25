import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/authenticate.js";
import { getRecentBookings, getSummary } from "../controllers/dashboard.controller.js";

export const dashboardRouter = Router();

// Staff only, like the rest of the console API.
dashboardRouter.use(requireAuth, requireRole("ADMIN", "STAFF"));

dashboardRouter.get("/summary", getSummary);
dashboardRouter.get("/recent-bookings", getRecentBookings);
