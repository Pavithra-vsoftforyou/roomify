import { Router } from "express";
import { availability, detail, search, suggest } from "../controllers/hotels.controller.js";

export const hotelsRouter = Router();

hotelsRouter.get("/", search);
hotelsRouter.get("/suggest", suggest);
hotelsRouter.get("/:slug/availability", availability);
hotelsRouter.get("/:slug", detail);
