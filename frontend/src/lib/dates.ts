import type { Room } from "@/types";

const MS_PER_DAY = 86_400_000;

/** Reads a YYYY-MM-DD calendar date in UTC so no time zone shifts the day. */
function parseDate(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

/** Formats a Date as YYYY-MM-DD, for <input type="date"> and API calls. */
export function toDateInput(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  const result = parseDate(date);
  result.setUTCDate(result.getUTCDate() + days);
  return toDateInput(result);
}

/** Nights between check-in and check-out. Never negative. */
export function calculateNights(checkIn: string, checkOut: string): number {
  const nights = Math.round((parseDate(checkOut).getTime() - parseDate(checkIn).getTime()) / MS_PER_DAY);
  return Math.max(0, nights);
}

/** Every night of a stay, as the date the night starts on. */
export function nightsOfStay(checkIn: string, checkOut: string): string[] {
  return Array.from({ length: calculateNights(checkIn, checkOut) }, (_, index) => addDays(checkIn, index));
}

/** Friday and Saturday nights are charged at the weekend rate. */
export function isWeekendNight(date: string): boolean {
  const day = parseDate(date).getUTCDay();
  return day === 5 || day === 6;
}

export function nightlyRate(room: Pick<Room, "pricePerNight" | "weekendPricePerNight">, night: string): number {
  return isWeekendNight(night) ? (room.weekendPricePerNight ?? room.pricePerNight) : room.pricePerNight;
}

export function calculateStayTotal(
  room: Pick<Room, "pricePerNight" | "weekendPricePerNight">,
  checkIn: string,
  checkOut: string,
): number {
  return nightsOfStay(checkIn, checkOut).reduce((total, night) => total + nightlyRate(room, night), 0);
}

/** Tomorrow for two nights: the stay offered when the visitor hasn't picked dates. Server only, it reads the clock. */
export function defaultStayDates(): { checkIn: string; checkOut: string } {
  const checkIn = addDays(toDateInput(new Date()), 1);
  return { checkIn, checkOut: addDays(checkIn, 2) };
}

/** Reads check-in and check-out from URL search params, falling back to the default stay. */
export function stayDatesFrom(params: Record<string, string | string[] | undefined>): { checkIn: string; checkOut: string } {
  const checkIn = typeof params.checkIn === "string" && params.checkIn ? params.checkIn : undefined;
  const checkOut = typeof params.checkOut === "string" && params.checkOut ? params.checkOut : undefined;
  if (checkIn && checkOut && calculateNights(checkIn, checkOut) > 0) return { checkIn, checkOut };
  return defaultStayDates();
}
