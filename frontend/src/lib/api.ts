import "server-only";
import { apiBaseUrl } from "@/config/env";
import type { ApiErrorBody } from "@/types/api";

const REQUEST_TIMEOUT_MS = 8_000;

export type ApiErrorCode =
  | "UNREACHABLE"
  | "DATABASE_UNAVAILABLE"
  | "REQUEST_FAILED"
  | "INVALID_REQUEST"
  | "UNAUTHENTICATED"
  | "NOT_FOUND"
  | "CONFLICT";

export interface ApiFailure {
  ok: false;
  code: ApiErrorCode;
  status: number;
  /** The backend's own code, such as ROOM_UNAVAILABLE, when it sent one. */
  detail: string;
  message: string;
}

export type ApiResult<T> = { ok: true; data: T } | ApiFailure;

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH";
  body?: unknown;
  /** Session token, sent as a bearer header. */
  token?: string;
}

function codeFor(status: number): ApiErrorCode {
  if (status === 400) return "INVALID_REQUEST";
  if (status === 401) return "UNAUTHENTICATED";
  if (status === 404) return "NOT_FOUND";
  if (status === 409) return "CONFLICT";
  if (status === 503) return "DATABASE_UNAVAILABLE";
  return "REQUEST_FAILED";
}

/** Calls the backend. Returns a result instead of throwing, so one failed section doesn't take down the page. */
export async function apiRequest<T>(path: string, { method = "GET", body, token }: RequestOptions = {}): Promise<ApiResult<T>> {
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      method,
      headers: {
        Accept: "application/json",
        ...(body !== undefined && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "no-store",
    });
  } catch {
    return { ok: false, code: "UNREACHABLE", status: 0, detail: "UNREACHABLE", message: "The backend isn't responding" };
  }

  if (response.status === 204) return { ok: true, data: undefined as T };

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    return { ok: false, code: response.ok ? "REQUEST_FAILED" : codeFor(response.status), status: response.status, detail: "BAD_RESPONSE", message: "The backend sent an unreadable response" };
  }

  if (!response.ok) {
    const error = (payload as Partial<ApiErrorBody>).error;
    return {
      ok: false,
      code: codeFor(response.status),
      status: response.status,
      detail: error?.code ?? "REQUEST_FAILED",
      message: error?.message ?? "The backend returned an error",
    };
  }
  // Single results arrive as { data }, paged lists as { rows, meta } at the top level.
  const envelope = payload as { data?: T };
  return { ok: true, data: envelope.data !== undefined ? envelope.data : (payload as T) };
}

export function apiGet<T>(path: string, token?: string): Promise<ApiResult<T>> {
  return apiRequest<T>(path, { token });
}
