import { NextResponse, type NextRequest } from "next/server";
import { apiRequest } from "@/lib/api";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/session";
import type { SessionUser } from "@/types/api";

/** Signs in against the backend and keeps the token in an HttpOnly cookie. */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const result = await apiRequest<{ token: string; user: SessionUser }>("/auth/login", { method: "POST", body });
  if (!result.ok) {
    return NextResponse.json({ error: { code: result.detail, message: result.message } }, { status: result.status || 502 });
  }
  const response = NextResponse.json({ data: result.data.user });
  response.cookies.set(SESSION_COOKIE, result.data.token, sessionCookieOptions());
  return response;
}
