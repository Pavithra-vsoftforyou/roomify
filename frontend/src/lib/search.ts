import { calculateNights } from "@/lib/dates";

/** Who is travelling and how many rooms they want. */
export interface Party {
  adults: number;
  children: number;
  rooms: number;
}

export interface StaySearch {
  checkIn: string;
  checkOut: string;
  nights: number;
}

/** Everything a visitor chose in the search box. `stay` is null when they just browsed. */
export interface SearchContext extends Party {
  q: string;
  stay: StaySearch | null;
}

export type UrlParams = Record<string, string | string[] | undefined>;

export const PARTY_LIMITS = { adults: { min: 1, max: 10 }, children: { min: 0, max: 6 }, rooms: { min: 1, max: 5 } } as const;
export const DEFAULT_PARTY: Party = { adults: 2, children: 0, rooms: 1 };

function text(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function integer(value: string | string[] | undefined, fallback: number, { min, max }: { min: number; max: number }): number {
  const parsed = Number.parseInt(text(value) ?? "", 10);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
}

export function partyFrom(params: UrlParams): Party {
  // Older links carried a single `guests` count; read it as adults.
  const legacyGuests = integer(params.guests, DEFAULT_PARTY.adults, PARTY_LIMITS.adults);
  return {
    adults: integer(params.adults, legacyGuests, PARTY_LIMITS.adults),
    children: integer(params.children, DEFAULT_PARTY.children, PARTY_LIMITS.children),
    rooms: integer(params.rooms, DEFAULT_PARTY.rooms, PARTY_LIMITS.rooms),
  };
}

/** The searched dates, or null when the visitor didn't search by date. */
export function optionalStayFrom(params: UrlParams): StaySearch | null {
  const checkIn = text(params.checkIn);
  const checkOut = text(params.checkOut);
  if (!checkIn || !checkOut) return null;
  const nights = calculateNights(checkIn, checkOut);
  return nights > 0 ? { checkIn, checkOut, nights } : null;
}

export function searchContextFrom(params: UrlParams): SearchContext {
  return { q: text(params.q) ?? "", stay: optionalStayFrom(params), ...partyFrom(params) };
}

/** URL parameters that carry a search on to the next page. */
export function searchQuery(context: SearchContext, extra: Record<string, string> = {}): URLSearchParams {
  const params = new URLSearchParams(extra);
  if (context.q) params.set("q", context.q);
  if (context.stay) {
    params.set("checkIn", context.stay.checkIn);
    params.set("checkOut", context.stay.checkOut);
  }
  params.set("adults", String(context.adults));
  params.set("children", String(context.children));
  params.set("rooms", String(context.rooms));
  return params;
}

export function formatParty({ adults, children, rooms }: Party, { withRooms = false } = {}): string {
  const parts = [`${adults} ${adults === 1 ? "Adult" : "Adults"}`];
  if (children > 0) parts.push(`${children} ${children === 1 ? "Child" : "Children"}`);
  if (withRooms) parts.push(`${rooms} ${rooms === 1 ? "Room" : "Rooms"}`);
  return parts.join(" • ");
}
