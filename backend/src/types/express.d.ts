import type { SessionClaims } from "../utils/jwt.js";

declare global {
  namespace Express {
    interface Request {
      /** Set by requireAuth once the bearer token has been verified. */
      auth?: SessionClaims;
    }
  }
}

export {};
