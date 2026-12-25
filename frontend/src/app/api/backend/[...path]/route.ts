import { NextResponse, type NextRequest } from "next/server";
import { forwardToBackend } from "@/lib/proxy";
import { getSession } from "@/lib/session";

/** Backend paths the browser may reach through this proxy. Everything else is refused. */
const ALLOWED = [/^\/hotels(\/|$)/, /^\/bookings(\/|$)/, /^\/admin(\/|$)/];

async function relay(request: NextRequest, method: "GET" | "POST" | "PATCH", path: string[]): Promise<NextResponse> {
  const target = `/${path.map(encodeURIComponent).join("/")}`;
  if (!ALLOWED.some((pattern) => pattern.test(target))) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "No such endpoint" } }, { status: 404 });
  }
  const session = await getSession();
  return forwardToBackend(target, {
    method,
    token: session?.token,
    search: request.nextUrl.search,
    body: method === "GET" ? undefined : await request.arrayBuffer(),
    contentType: request.headers.get("content-type") ?? "application/json",
  });
}

export async function GET(request: NextRequest, { params }: RouteContext<"/api/backend/[...path]">) {
  return relay(request, "GET", (await params).path);
}

export async function POST(request: NextRequest, { params }: RouteContext<"/api/backend/[...path]">) {
  return relay(request, "POST", (await params).path);
}

export async function PATCH(request: NextRequest, { params }: RouteContext<"/api/backend/[...path]">) {
  return relay(request, "PATCH", (await params).path);
}
