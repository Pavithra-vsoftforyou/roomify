import { Router } from "express";
import * as admin from "../controllers/admin.controller.js";
import { requireAuth, requireRole } from "../middleware/authenticate.js";
import { hotelImages } from "../middleware/upload.js";

/** The console's API. Every route needs a signed-in ADMIN or STAFF user; a customer token gets 403. */
export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole("ADMIN", "STAFF"));

adminRouter.get("/stats", admin.stats);

adminRouter.get("/hotels", admin.hotels);
// Hotel forms may be multipart, with photos in the "images" field; plain JSON still works.
adminRouter.post("/hotels", hotelImages, admin.createHotel);
adminRouter.patch("/hotels/:id", hotelImages, admin.updateHotel);
adminRouter.patch("/hotels/:id/active", admin.setHotelActive);
adminRouter.get("/cities", admin.cities);
adminRouter.get("/room-types", admin.roomTypes);

adminRouter.get("/rooms", admin.rooms);
adminRouter.post("/rooms", admin.createRooms);
adminRouter.get("/facilities", admin.facilities);

adminRouter.get("/bookings", admin.bookings);
adminRouter.get("/customers", admin.customers);

adminRouter.get("/pricing", admin.pricing);
adminRouter.patch("/pricing/:id", admin.updatePricing);

adminRouter.get("/inventory", admin.inventory);
adminRouter.get("/conflicts", admin.conflicts);
