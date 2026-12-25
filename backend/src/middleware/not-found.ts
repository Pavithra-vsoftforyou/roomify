import type { RequestHandler } from "express";
import { ApiError } from "../utils/api-error.js";

export const notFound: RequestHandler = (req) => {
  throw new ApiError(404, "NOT_FOUND", `No endpoint matches ${req.method} ${req.path}`);
};
