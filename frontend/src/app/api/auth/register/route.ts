import type { NextRequest } from "next/server";
import { forwardToBackend } from "@/lib/proxy";

export async function POST(request: NextRequest) {
  return forwardToBackend("/auth/register", { method: "POST", body: await request.text() });
}
