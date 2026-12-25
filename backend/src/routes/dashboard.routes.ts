import { Router } from "express";
import { getRecentBookings, getSummary } from "../controllers/dashboard.controller.js";

export const dashboardRouter = Router();

dashboardRouter.get("/summary", getSummary);
dashboardRouter.get("/recent-bookings", getRecentBookings);
