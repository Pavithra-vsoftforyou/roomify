import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { Prisma } from "../generated/prisma/client.js";
import { ApiError } from "../utils/api-error.js";

/** Can't reach, timed out, access denied, database missing, table missing, pool timeout. */
const DATABASE_UNAVAILABLE_CODES = new Set(["P1000", "P1001", "P1002", "P1003", "P1008", "P1010", "P1017", "P2021", "P2024"]);
const CONNECTION_ERROR_CODES = new Set(["ECONNREFUSED", "ECONNRESET", "ENOTFOUND", "ETIMEDOUT"]);

function isDatabaseUnavailable(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientInitializationError) return true;
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return DATABASE_UNAVAILABLE_CODES.has(error.code) || CONNECTION_ERROR_CODES.has(error.code);
  }
  return false;
}

/** Body-parser errors (malformed JSON, body too large) carry a 4xx status. */
function clientErrorStatus(error: unknown): number | undefined {
  if (!(error instanceof Error) || !("status" in error)) return undefined;
  const { status } = error;
  return typeof status === "number" && status >= 400 && status < 500 ? status : undefined;
}

function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof ZodError) {
    const details = error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
    return new ApiError(400, "INVALID_REQUEST", details);
  }
  const status = clientErrorStatus(error);
  if (status) return new ApiError(status, "INVALID_REQUEST", "The request could not be read");
  if (isDatabaseUnavailable(error)) {
    return new ApiError(503, "DATABASE_UNAVAILABLE", "The database is not available");
  }
  return new ApiError(500, "INTERNAL_ERROR", "Something went wrong on the server");
}

// Express recognises error handlers by their four parameters.
export const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const apiError = toApiError(error);
  if (apiError.statusCode >= 500) {
    console.error(`${req.method} ${req.path} failed:`, error);
  }
  res.status(apiError.statusCode).json({ error: { code: apiError.code, message: apiError.message } });
};
