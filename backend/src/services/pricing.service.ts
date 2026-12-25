import type { Prisma } from "../generated/prisma/client.js";
import { eachNight, isWeekendNight, toDateOnly } from "../utils/dates.js";
import type { Stay } from "./availability.service.js";

/** Applied to every booking. Shown to the guest as a separate line. */
export const TAX_RATE = 0.12;

export interface NightRate {
  date: string;
  rate: number;
}

export interface StayQuote {
  nights: NightRate[];
  nightCount: number;
  /** Per room, before tax. */
  subtotal: number;
  averageRate: number;
}

export function money(value: number): number {
  return Math.round(value * 100) / 100;
}

export function toNumber(value: Prisma.Decimal | number | null | undefined): number | null {
  return value === null || value === undefined ? null : Number(value);
}

/** One rate per night: a DailyPricing override wins, then the weekend price, then the base price. */
export function quoteStay(
  roomType: { basePrice: Prisma.Decimal; weekendPrice: Prisma.Decimal | null },
  overrides: { date: Date; price: Prisma.Decimal }[],
  stay: Stay,
): StayQuote {
  const overrideByDate = new Map(overrides.map((row) => [toDateOnly(row.date), Number(row.price)]));
  const base = Number(roomType.basePrice);
  const weekend = roomType.weekendPrice === null ? base : Number(roomType.weekendPrice);

  const nights = eachNight(stay.checkIn, stay.checkOut).map((night) => {
    const date = toDateOnly(night);
    return { date, rate: overrideByDate.get(date) ?? (isWeekendNight(night) ? weekend : base) };
  });
  const subtotal = money(nights.reduce((sum, night) => sum + night.rate, 0));
  return { nights, nightCount: nights.length, subtotal, averageRate: nights.length ? money(subtotal / nights.length) : 0 };
}

export function taxOn(subtotal: number): number {
  return money(subtotal * TAX_RATE);
}
