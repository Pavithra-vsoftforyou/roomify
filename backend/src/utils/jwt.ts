import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "../config/env.js";
import type { UserRole } from "../generated/prisma/enums.js";

/** What a session token says about its holder. The frontend shows name and email; the API trusts only `sub`. */
export interface SessionClaims {
  sub: string;
  email: string;
  name: string;
  role: UserRole;
}

interface Payload extends SessionClaims {
  iat: number;
  exp: number;
}

const ROLES: ReadonlySet<string> = new Set<UserRole>(["ADMIN", "STAFF", "CUSTOMER"]);
const HEADER = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");

function sign(data: string): string {
  return createHmac("sha256", env.AUTH_SECRET).update(data).digest("base64url");
}

/** A compact HS256 JWT. No library: the format is three base64url parts and one HMAC. */
export function signSessionToken(claims: SessionClaims, ttlSeconds: number): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: Payload = { ...claims, iat: now, exp: now + ttlSeconds };
  const body = `${HEADER}.${Buffer.from(JSON.stringify(payload)).toString("base64url")}`;
  return `${body}.${sign(body)}`;
}

/** The claims if the signature is ours and the token hasn't expired, otherwise null. */
export function verifySessionToken(token: string): SessionClaims | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, payload, signature] = parts as [string, string, string];

  const actual = Buffer.from(signature);
  const expected = Buffer.from(sign(`${header}.${payload}`));
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString()) as Partial<Payload>;
    if (typeof parsed.sub !== "string" || typeof parsed.exp !== "number" || parsed.exp <= Date.now() / 1000) return null;
    if (typeof parsed.role !== "string" || !ROLES.has(parsed.role)) return null;
    return { sub: parsed.sub, email: String(parsed.email ?? ""), name: String(parsed.name ?? ""), role: parsed.role as UserRole };
  } catch {
    return null;
  }
}
