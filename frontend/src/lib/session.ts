import "server-only";
import { cookies } from "next/headers";
import { connection } from "next/server";

/** HttpOnly cookie on the frontend's own origin that carries the backend session token. */
export const SESSION_COOKIE = "roomify_session";
export const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

export interface Session {
  token: string;
  userId: string;
  name: string;
  email: string;
  role: "ADMIN" | "STAFF" | "CUSTOMER";
}

/**
 * The signed-in guest, read from the token's payload for display. The signature is not checked
 * here: every data request forwards the token and the backend verifies it before answering.
 */
export async function getSession(): Promise<Session | null> {
  // The expiry check reads the clock, which only a request-time render may do.
  await connection();
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = token.split(".")[1];
  if (!payload) return null;
  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString()) as Partial<Record<"sub" | "name" | "email" | "role", string>> & { exp?: number };
    if (typeof claims.sub !== "string" || typeof claims.exp !== "number" || claims.exp <= Date.now() / 1000) return null;
    const role = claims.role === "ADMIN" || claims.role === "STAFF" ? claims.role : "CUSTOMER";
    return { token, userId: claims.sub, name: claims.name ?? "", email: claims.email ?? "", role };
  } catch {
    return null;
  }
}

export function sessionCookieOptions(maxAge: number = SESSION_MAX_AGE_SECONDS) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}
