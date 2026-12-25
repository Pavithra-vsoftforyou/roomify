/**
 * Read on the server only. The browser never calls the API directly yet, so the
 * address is not exposed through a NEXT_PUBLIC_ variable.
 */
export const apiBaseUrl = (process.env.API_BASE_URL ?? "http://127.0.0.1:4000/api/v1").replace(/\/+$/, "");
