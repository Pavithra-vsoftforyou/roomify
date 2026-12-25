import "server-only";
import { NextResponse } from "next/server";
import { apiBaseUrl } from "@/config/env";

const REQUEST_TIMEOUT_MS = 10_000;
/** File uploads take longer than a JSON call. */
const UPLOAD_TIMEOUT_MS = 60_000;

/**
 * Forwards a browser request to the backend and relays the answer as-is, adding the session
 * token as a bearer header. The backend address never reaches the browser.
 */
export async function forwardToBackend(
  path: string,
  {
    method,
    body,
    contentType = "application/json",
    token,
    search = "",
  }: {
    method: "GET" | "POST" | "PATCH";
    /** The request body as sent by the browser: JSON text, or the raw bytes of a multipart form. */
    body?: string | ArrayBuffer;
    /** The browser's Content-Type, kept so multipart boundaries survive the hop. */
    contentType?: string;
    token?: string;
    search?: string;
  },
): Promise<NextResponse> {
  const isUpload = contentType.startsWith("multipart/form-data");
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}${search}`, {
      method,
      headers: {
        Accept: "application/json",
        ...(body !== undefined && { "Content-Type": contentType }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body,
      signal: AbortSignal.timeout(isUpload ? UPLOAD_TIMEOUT_MS : REQUEST_TIMEOUT_MS),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ error: { code: "UNREACHABLE", message: "The backend isn't responding. Please try again." } }, { status: 502 });
  }
  if (response.status === 204) return new NextResponse(null, { status: 204 });
  const text = await response.text();
  return new NextResponse(text, { status: response.status, headers: { "Content-Type": "application/json" } });
}
