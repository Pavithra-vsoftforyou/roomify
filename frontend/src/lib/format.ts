const LOCALE = "en-GB";

const numberFormat = new Intl.NumberFormat(LOCALE);
// Booking dates are calendar dates, so they are read and printed in UTC to avoid shifting a day.
const dateFormat = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function formatNumber(value: number): string {
  return numberFormat.format(value);
}

/** Formats a YYYY-MM-DD date. */
export function formatDate(date: string): string {
  return dateFormat.format(new Date(`${date}T00:00:00Z`));
}

const dayFormat = new Intl.DateTimeFormat(LOCALE, { day: "numeric", timeZone: "UTC" });
const dayMonthFormat = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "short", timeZone: "UTC" });

/**
 * Formats two YYYY-MM-DD dates as one range, such as "24–28 Dec 2026" or "30 Dec 2026 – 2 Jan 2027".
 * Built by hand: Intl's formatRange spaces the dash differently in Node and in browsers, which breaks hydration.
 */
export function formatDateRange(from: string, to: string): string {
  const start = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  if (from === to) return dateFormat.format(start);
  if (from.slice(0, 7) === to.slice(0, 7)) return `${dayFormat.format(start)}–${dateFormat.format(end)}`;
  if (from.slice(0, 4) === to.slice(0, 4)) return `${dayMonthFormat.format(start)} – ${dateFormat.format(end)}`;
  return `${dateFormat.format(start)} – ${dateFormat.format(end)}`;
}

/** Price with a symbol, such as "$185" or "$172.50". Decimals appear only when the amount has them. */
export function formatMoney(amount: string | number, currency: string): string {
  const value = Number(amount);
  const digits = Number.isInteger(value) ? 0 : 2;
  return new Intl.NumberFormat("en-US", { style: "currency", currency, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
}

export function formatNights(nights: number): string {
  return `${nights} ${nights === 1 ? "night" : "nights"}`;
}

export function formatGuests(guests: number): string {
  return `${guests} ${guests === 1 ? "guest" : "guests"}`;
}
