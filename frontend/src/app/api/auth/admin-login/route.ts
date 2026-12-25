import { NextResponse, type NextRequest } from "next/server";
import { apiRequest } from "@/lib/api";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/session";
import type { SessionUser } from "@/types/api";

/**
 * Signs in to the console. A customer account gets no session here: the cookie is only set
 * for ADMIN and STAFF, so a guest's password never opens /admin.
 */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const result = await apiRequest<{ token: string; user: SessionUser }>("/auth/login", { method: "POST", body });
  if (!result.ok) {
    return NextResponse.json({ error: { code: result.detail, message: result.message } }, { status: result.status || 502 });
  }
  const { token, user } = result.data;
  if (user.role !== "ADMIN" && user.role !== "STAFF") {
    await apiRequest("/auth/logout", { method: "POST", token });
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "This account does not have admin access" } }, { status: 403 });
  }
  const response = NextResponse.json({ data: user });
  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  return response;
}
