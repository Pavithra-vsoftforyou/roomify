import type { ApiErrorBody } from "@/types/api";

export type MutationResult<T> = { ok: true; data: T } | { ok: false; message: string };

/**
 * Browser-side call through the proxy for the console's forms. Returns a result, never throws.
 * A FormData body is sent as multipart (for file uploads); anything else as JSON.
 */
export async function adminMutate<T = unknown>(path: string, method: "POST" | "PATCH", body: unknown): Promise<MutationResult<T>> {
  let response: Response;
  try {
    response =
      body instanceof FormData
        ? await fetch(`/api/backend/admin${path}`, { method, body })
        : await fetch(`/api/backend/admin${path}`, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    return { ok: false, message: "The server isn't responding. Please try again." };
  }
  if (response.status === 204) return { ok: true, data: undefined as T };
  const payload = (await response.json().catch(() => null)) as { data?: T } | ApiErrorBody | null;
  if (!response.ok) {
    const message = payload && "error" in payload ? payload.error.message : "The request failed. Please try again.";
    return { ok: false, message: response.status === 401 ? "Your session has ended. Sign in again." : message };
  }
  return { ok: true, data: (payload as { data: T }).data };
}

export async function adminFetch<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(`/api/backend/admin${path}`);
    if (!response.ok) return null;
    return ((await response.json()) as { data: T }).data;
  } catch {
    return null;
  }
}
