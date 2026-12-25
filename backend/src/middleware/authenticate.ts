import type { Request, RequestHandler } from "express";
import type { UserRole } from "../generated/prisma/enums.js";
import { ApiError } from "../utils/api-error.js";
import { verifySessionToken, type SessionClaims } from "../utils/jwt.js";

/** Rejects the request unless it carries a valid `Authorization: Bearer <token>` header. */
export const requireAuth: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice("Bearer ".length) : undefined;
  const claims = token ? verifySessionToken(token) : null;
  if (!claims) {
    next(new ApiError(401, "UNAUTHENTICATED", "Sign in to continue"));
    return;
  }
  req.auth = claims;
  next();
};

/** The verified session on a route behind requireAuth. */
export function sessionOf(req: Request): SessionClaims {
  if (!req.auth) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue");
  return req.auth;
}

/** Behind requireAuth: refuses anyone whose role isn't listed. A customer token gets 403, never admin data. */
export function requireRole(...roles: UserRole[]): RequestHandler {
  return (req, _res, next) => {
    const role = req.auth?.role;
    if (!role || !roles.includes(role as UserRole)) {
      next(new ApiError(403, "FORBIDDEN", "This area is for hotel staff"));
      return;
    }
    next();
  };
}
