import { NextResponse } from "next/server";
import { apiRequest } from "@/lib/api";
import { getSession, SESSION_COOKIE, sessionCookieOptions } from "@/lib/session";

/** Clears the session cookie. The backend only records the event. */
export async function POST() {
  const session = await getSession();
  if (session) await apiRequest("/auth/logout", { method: "POST", token: session.token });
  const response = new NextResponse(null, { status: 204 });
  response.cookies.set(SESSION_COOKIE, "", sessionCookieOptions(0));
  return response;
}
