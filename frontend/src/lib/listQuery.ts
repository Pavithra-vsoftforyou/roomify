/** Shared between the admin list pages and their filter bars: the URL is the only state. */
export type UrlParams = Record<string, string | string[] | undefined>;

export const PAGE_SIZES = [10, 25, 50] as const;

/** Keeps only non-empty string values, so the backend never sees "" or repeated keys. */
export function cleanParams(params: UrlParams): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string" && value.trim()) result[key] = value.trim();
  }
  return result;
}

/** The query string to send to the backend, straight from the page's URL. */
export function listQueryString(params: UrlParams, defaults: Record<string, string> = {}): string {
  const query = new URLSearchParams({ ...defaults, ...cleanParams(params) });
  const text = query.toString();
  return text ? `?${text}` : "";
}
