import { Router } from "express";
import { cancel, create, getMine, listMine } from "../controllers/bookings.controller.js";
import { requireAuth } from "../middleware/authenticate.js";

/** Every booking route needs a signed-in guest, and each one only ever touches that guest's bookings. */
export const bookingsRouter = Router();

bookingsRouter.use(requireAuth);
bookingsRouter.post("/", create);
bookingsRouter.get("/", listMine);
bookingsRouter.get("/:reference", getMine);
bookingsRouter.post("/:id/cancel", cancel);
