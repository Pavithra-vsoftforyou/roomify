import { Router } from "express";
import { dashboardRouter } from "./dashboard.routes.js";
import { healthRouter } from "./health.routes.js";

/** Every version 1 endpoint. Mounted at /api/v1. */
export const apiRouter = Router();

apiRouter.use("/health", healthRouter);
apiRouter.use("/dashboard", dashboardRouter);
